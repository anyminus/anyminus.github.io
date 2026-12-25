import {API,STAGES,session,metricRows,seconds,trackId,dateTime} from './metrics.js';
const $=id=>document.getElementById(id);
const content=$('content'),status=$('status'),refresh=$('refresh'),form=$('lookup'),select=$('stage');
let summary=null,active=null,timer=null;
function access(){let shared=null,legacy=null;try{shared=localStorage.getItem('anyminus.panel.shared-session.v2')}catch{}try{legacy=sessionStorage.getItem('anyminus.panel.session.v1')}catch{}return session(shared,legacy)}
function same(a,b){return !!a&&!!b&&a.token===b.token&&a.expiry===b.expiry}
function clear(){active?.abort();active=null;refresh.disabled=false;clearTimeout(timer);summary=null;content.hidden=true;for(const id of ['lyrics-alert','lyrics-head','lyrics-days','lyrics','lyrics-info','health','scan','previous','metrics','chart','days','timeline'])$(id).replaceChildren();$('timeline-status').textContent='';$('track').value='';refresh.disabled=false}
function protect(){const a=access();if(!a||active&&!same(active.auth,a)){clear();status.textContent='Войдите в панель управления.';return false}return true}
async function load(id){
 const auth=access();if(!auth){clear();status.textContent='Войдите в панель управления.';return}
 active?.abort();const request=new AbortController();request.auth=auth;active=request;
 if(id)$('timeline-status').textContent='Загрузка…';else{status.textContent='Загрузка…';refresh.disabled=true}
 try{
 const url=new URL(API);if(id)url.searchParams.set('trackId',id);
 const response=await fetch(url,{headers:{Authorization:'Bearer '+auth.token},credentials:'omit',cache:'no-store',redirect:'error',signal:request.signal});
 if(active!==request||!same(auth,access()))return;
 if(response.status===401||response.status===403){clear();status.textContent='Нет доступа. Войдите в панель управления.';return}
 if(!response.ok)throw Error('unavailable');
 const data=await response.json();if(active!==request||!same(auth,access()))return;
 if(id){if(data.trackId!==id||!Array.isArray(data.events))throw Error('invalid');renderTimeline(data.events);$('timeline-status').textContent=data.events.length?'':'Событий нет.'}
 else{if(data.schemaVersion!==1||data.windowDays!==30||!Array.isArray(data.groups)||!Array.isArray(data.daily))throw Error('invalid');summary=data;renderSummary();content.hidden=false;status.textContent='Данные на '+dateTime(data.observedAt)+' (МСК)'}
 clearTimeout(timer);timer=setTimeout(protect,Math.max(0,auth.expiry-Date.now()+1));
 }catch(e){if(active!==request||request.signal.aborted)return;if(id){$('timeline').replaceChildren();$('timeline-status').textContent='История пока недоступна.'}else{clear();status.textContent='Статистика пока недоступна.'}}finally{if(active===request)refresh.disabled=false}
}
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function row(parent,values){const tr=node('tr');for(const v of values)tr.append(node('td',v));parent.append(tr)}
function renderHealth(h){
 const grid=$('health'),status=$('scan'),previous=$('previous');
 grid.replaceChildren();previous.textContent='';
 if(!h||!Number.isSafeInteger(h.updated)||!['songs','verified','sizeOnly','missing','mismatch','invalid','unavailable'].every(k=>Number.isSafeInteger(h[k])&&h[k]>=0)){
  status.textContent='Данные проверки R2 пока недоступны';return;
 }
 const problems=h.missing+h.mismatch+h.invalid;
 const alert=h.stale||problems>0||h.unavailable>0;
 status.setAttribute('role',alert?'alert':'status');
 status.textContent=(h.stale?'Проверка задерживается':h.running?'Идёт проверка':'Проверка завершена')+' · '+new Date(h.updated).toLocaleString('ru-RU')+(alert?' · Требуется внимание':'');
 for(const [label,value] of [['Проверено песен',h.songs],['Совпал SHA-256',h.verified],['Совпал только размер',h.sizeOnly],['Нет файла',h.missing],['Размер или хеш не совпал',h.mismatch],['Неверные данные файла',h.invalid],['Не удалось проверить',h.unavailable]]){
  const card=node('div',undefined,'metric');card.append(node('small',label),node('strong',String(value)));grid.append(card);
 }
 previous.textContent='Для каждой песни проверяются две дорожки. Аудио не скачивается.';
 if(h.running&&h.last)previous.textContent+=' Прошлый обход — '+h.last.songs+' песен, ошибок — '+(h.last.missing+h.last.mismatch+h.last.invalid)+', без ответа — '+h.last.unavailable+'.';
}
function renderLyrics(q){
 const grid=$('lyrics'),info=$('lyrics-info');
 grid.replaceChildren();
 const labels={queued:'Поставлено в очередь',found:'Найдено у сторонних сервисов',sdk:'Найдено у поставщика',not_found:'Текст не найден',errors:'Ошибок',retries:'Повторных попыток',cached:'Ответов из базы'};
 const days=$('lyrics-days'),head=$('lyrics-head'),alert=$('lyrics-alert');
 days.replaceChildren();head.replaceChildren();alert.hidden=true;alert.textContent='';
 const valid=r=>r&&Object.keys(labels).every(k=>Number.isSafeInteger(r[k])&&r[k]>=0);
 if(!valid(q)||q.day!==new Date().toISOString().slice(0,10)){
  info.textContent='Статистика очереди пока недоступна';return;
 }
 const problems=[];
 if(q.failures>=3)problems.push('Ошибок подряд — '+q.failures);
 if(q.lastSweep&&Date.now()-q.lastSweep>300000)problems.push('Фоновая проверка задерживается более пяти минут');
 alert.hidden=!problems.length;alert.textContent=problems.join(' · ');
 const period=Number($('lyrics-window').value);
 const rows=new Map((q.history||[]).filter(valid).map(r=>[r.day,r]));
 rows.set(q.day,q);
 const totals=Object.fromEntries(Object.keys(labels).map(k=>[k,0]));
 const heading=node('tr');heading.append(node('th','Дата UTC'));
 for(const label of Object.values(labels))heading.append(node('th',label));
 if(period>1)head.append(heading);
 let count=0;
 for(let i=0;i<period;i++){
  const day=new Date(Date.parse(q.day)-i*86400000).toISOString().slice(0,10);
  const row=rows.get(day),tr=node('tr');tr.append(node('td',day));
  if(row)count++;
  for(const key of Object.keys(labels)){
   if(row)totals[key]+=row[key];
   tr.append(node('td',row?String(row[key]):'—'));
  }
  if(period>1)days.append(tr);
 }
 info.textContent='События с повторами · UTC · дней с данными '+count+' из '+period+' · прочерк означает отсутствие данных';
 for(const [key,label] of Object.entries(labels)){
  const card=node('div',undefined,'metric');card.append(node('small',label),node('strong',String(totals[key])));grid.append(card);
 }
}
$('lyrics-window').addEventListener('change',()=>renderLyrics(summary?.lyricsQueue));
setInterval(()=>{if(summary&&!document.hidden&&!refresh.disabled&&!$('track').value)void load()},60000);
function renderSummary(){renderLyrics(summary.lyricsQueue);renderHealth(summary.catalogHealth);const rows=metricRows(summary.groups),map=new Map(rows.map(r=>[r.stage,r]));$('metrics').replaceChildren();for(const [key,label] of Object.entries(STAGES)){const r=map.get(key),card=node('div',undefined,'metric');card.append(node('small',label),node('strong',r?seconds(r.mean_ms):'—'),node('p','P95: '+(r?seconds(r.p95_ms):'—')),node('small',r?r.samples+' замеров':'Нет замеров'));$('metrics').append(card)}renderDays()}
function renderDays(){const days=$('days'),chart=$('chart');days.replaceChildren();chart.replaceChildren();if(!summary)return;const rows=metricRows(summary.daily,true).filter(r=>r.stage===select.value).sort((a,b)=>a.day.localeCompare(b.day));for(const r of rows)row(days,[r.day,seconds(r.mean_ms),seconds(r.p95_ms),String(r.samples)]);if(!rows.length){chart.textContent='Нет измерений за выбранный период.';return}
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 600 210');svg.setAttribute('role','img');svg.setAttribute('aria-label','Среднее время и P95 по дням. Значения в таблице ниже.');const max=Math.max(1,...rows.map(r=>Math.max(r.mean_ms,r.p95_ms)));const start=Date.parse(rows[0].day),end=Date.parse(rows.at(-1).day);const x=r=>40+(end===start?260:(Date.parse(r.day)-start)/(end-start)*520),y=v=>180-v/max*150;
 for(const [field,cls] of [['mean_ms','mean'],['p95_ms','p95']]){let previous=null;for(const r of rows){if(previous&&Date.parse(r.day)-Date.parse(previous.day)===86400000){const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:x(previous),y1:y(previous[field]),x2:x(r),y2:y(r[field]),class:cls}))line.setAttribute(k,String(v));svg.append(line)}const dot=document.createElementNS(ns,'circle');for(const [k,v] of Object.entries({cx:x(r),cy:y(r[field]),r:3,class:cls}))dot.setAttribute(k,String(v));svg.append(dot);previous=r}}
 const label=document.createElementNS(ns,'text');label.setAttribute('x','40');label.setAttribute('y','20');label.textContent=seconds(max);svg.append(label);chart.append(svg,node('p','Фиолетовый — среднее · янтарный — P95','muted'))}
function renderTimeline(events){const tbody=$('timeline');tbody.replaceChildren();for(const e of events.slice(0,200)){if(!e||typeof e.observed_at!=='string')continue;const label=Object.hasOwn(STAGES,e.stage)?STAGES[e.stage]:String(e.stage??'—').slice(0,60);row(tbody,[dateTime(e.observed_at),label,String(e.state??'—').slice(0,40),Number.isSafeInteger(e.attempt)?String(e.attempt):'—'])}}
for(const [key,label] of Object.entries(STAGES)){const option=node('option',label);option.value=key;select.append(option)}
select.addEventListener('change',renderDays);refresh.addEventListener('click',()=>load());form.addEventListener('submit',e=>{e.preventDefault();const id=trackId($('track').value);if(id){$('timeline').replaceChildren();load(id)}});addEventListener('storage',protect);addEventListener('pageshow',protect);document.addEventListener('visibilitychange',()=>{if(!document.hidden)protect()});load();
