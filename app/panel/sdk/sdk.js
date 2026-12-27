import {API,session,trackId,dateTime} from '../performance/metrics.js';
const $=id=>document.getElementById(id);
const lookup=$('lookup-panel'),result=$('result'),status=$('status'),form=$('lookup'),submit=$('submit'),copy=$('copy');
let active=null,authorized=null,timer=null,displayed=null,healthRequest=null;
function access(){let shared=null,legacy=null;try{shared=localStorage.getItem('anyminus.panel.shared-session.v2')}catch{}try{legacy=sessionStorage.getItem('anyminus.panel.session.v1')}catch{}return session(shared,legacy)}
function same(a,b){return !!a&&!!b&&a.token===b.token&&a.expiry===b.expiry}
function clearResult(){displayed=null;result.hidden=true;$('json').textContent='';$('classification').replaceChildren();$('receipt').textContent='';$('copy-status').textContent=''}
function clear(){clearHealth();$('health').open=false;active?.abort();active=null;authorized=null;clearTimeout(timer);clearResult();lookup.hidden=true;submit.disabled=false;$('track').value=''}
function protect(){if(!same(authorized,access())){clear();status.textContent='Войдите в панель как владелец.';return false}return true}
async function request(path,auth,signal){return fetch(new URL(path,API),{headers:{Authorization:'Bearer '+auth.token},credentials:'omit',cache:'no-store',redirect:'error',signal})}
async function authorize(){const auth=access();if(!auth){clear();status.textContent='Войдите в панель как владелец.';return}active?.abort();const req=new AbortController();active=req;
 try{const r=await request('/admin/v1/me',auth,req.signal);if(!r.ok)throw Error('denied');const me=await r.json();if(active!==req||!same(auth,access()))return;if(me.accessRole!=='owner')throw Error('denied');authorized=auth;lookup.hidden=false;status.textContent='Введите ID трека.';clearTimeout(timer);timer=setTimeout(protect,Math.max(0,auth.expiry-Date.now()+1))}
 catch(e){if(active!==req||req.signal.aborted)return;clear();status.textContent='Доступ только для владельца панели.'}
}
const cell=v=>v===undefined||v===null?'—':typeof v==='object'?JSON.stringify(v):String(v);
function render(data){const compact=data.responses.tracks?.result?.[0],full=data.responses.tracks_full_info?.result?.track;const body=$('classification');body.replaceChildren();
 for(const [name,track] of [['tracks',compact],['full-info',full]]){const albums=Array.isArray(track?.albums)&&track.albums.length?track.albums:[null];for(const album of albums){const row=document.createElement('tr');for(const v of [name,track?.type,album?.type,album?.metaType??album?.meta_type,album?.genre,track?.rememberPosition??track?.remember_position]){const td=document.createElement('td');td.textContent=cell(v);row.append(td)}body.append(row)}}
 displayed=JSON.stringify(data,null,2);$('json').textContent=displayed;$('receipt').textContent='Track ID '+data.trackId+' · SDK '+data.sdkVersion+' · '+dateTime(data.fetchedAt)+' (МСК)';result.hidden=false}
form.addEventListener('submit',async e=>{e.preventDefault();if(!protect())return;const id=trackId($('track').value.trim());if(!id)return;const auth=authorized;active?.abort();const req=new AbortController();active=req;clearResult();submit.disabled=true;status.textContent='Получение ответа SDK…';
 try{const r=await request('/admin/v1/sdk/track?trackId='+encodeURIComponent(id),auth,req.signal);if(active!==req||!same(auth,access()))return;if(r.status===401||r.status===403){clear();status.textContent='Сессия истекла или доступ отозван.';return}if(r.status===404){status.textContent='Запись не найдена в каталоге SDK.';return}if(r.status===429){status.textContent='Превышен лимит запросов.';return}if(!r.ok)throw Error('unavailable');const data=await r.json();if(active!==req||!same(auth,access()))return;if(data.schemaVersion!==1||data.trackId!==id||data.redacted!==true||!data.responses?.tracks||!data.responses?.tracks_full_info)throw Error('invalid');render(data);status.textContent='Ответ получен.'}
 catch(e){if(active!==req||req.signal.aborted)return;clearResult();status.textContent='Диагностика недоступна.'}finally{if(active===req)submit.disabled=false}
});
copy.addEventListener('click',async()=>{if(!protect()||displayed===null)return;try{await navigator.clipboard.writeText(displayed);if(protect())$('copy-status').textContent='JSON скопирован.'}catch{if(protect())$('copy-status').textContent='Не удалось скопировать. Выделите текст вручную.'}});

const healthNames=Object.freeze({yandex_sdk:'Яндекс Музыка',lrclib:'LRCLIB',lyrics_ovh:'Lyrics.ovh',karaoke_ru:'Karaoke.ru',naizust:'Naizust',teksti:'Teksti-pesen'});
const healthStates=Object.freeze({healthy:'Работает',degraded:'Частичный сбой',unavailable:'Недоступен',parser_error:'Ошибка разбора',rate_limited:'Лимит запросов',unknown:'Нет свежих данных',disabled:'Отключён'});
function clearHealth(message='Откройте раздел, чтобы проверить доступность.'){
 healthRequest?.abort();healthRequest=null;
 $('health-rows').replaceChildren();$('health-status').textContent=message;$('health-refresh').disabled=false;
}
function boundedInt(value,min,max){return Number.isSafeInteger(value)&&value>=min&&value<=max?String(value):'—'}
function boundedPercent(value){return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100?value.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%':'—'}
function healthDate(value){return Number.isSafeInteger(value)&&value>0&&value<=8640000000000000?dateTime(value):'—'}
function renderHealth(rows){
 if(!Array.isArray(rows))return false;
 const known=new Map();
 for(const item of rows.slice(0,6)){if(item&&typeof item.provider==='string'&&Object.hasOwn(healthNames,item.provider)&&!known.has(item.provider))known.set(item.provider,item)}
 const fragment=document.createDocumentFragment();
 for(const [key,label] of Object.entries(healthNames)){
  const row=known.get(key)??{};
  const tr=document.createElement('tr');
  const state=typeof row.state==='string'&&Object.hasOwn(healthStates,row.state)?healthStates[row.state]:healthStates.unknown;
  for(const value of [label,state,boundedInt(row.durationMs,0,60000),boundedInt(row.httpStatus,100,599),boundedInt(row.failures,0,Number.MAX_SAFE_INTEGER),boundedPercent(row.successPercent),boundedPercent(row.foundPercent),boundedInt(row.samples,0,100),healthDate(row.lastSuccess),healthDate(row.incidentSince),healthDate(row.recoveredAt)]){
   const td=document.createElement('td');td.textContent=value;tr.append(td);
  }
  fragment.append(tr);
 }
 $('health-rows').replaceChildren(fragment);return true;
}
async function refreshHealth(){
 if(!$('health').open||!protect())return;
 clearHealth('Загружаем данные…');const auth=authorized;
 const controller=new AbortController();healthRequest=controller;$('health-refresh').disabled=true;
 const timeout=setTimeout(()=>controller.abort(),12000);
 const current=()=>healthRequest===controller&&$('health').open&&same(auth,authorized)&&same(auth,access());
 try{
  const response=await request('/admin/v1/snapshot',auth,controller.signal);
  if(!current()){if(healthRequest===controller&&!same(auth,access()))protect();return}
  if(response.status===401||response.status===403){clear();status.textContent='Сессия истекла или доступ отозван.';return}
  if(!response.ok)throw Error('health unavailable');
  const data=await response.json();
  if(!current()){if(healthRequest===controller&&!same(auth,access()))protect();return}
  if(data?.accessRole!=='owner'){clear();status.textContent='Доступ только для владельца панели.';return}
  if(!renderHealth(data?.telemetry?.lyricsHealth))throw Error('health unavailable');
  $('health-status').textContent='Состояние по последним наблюдениям. Здесь нет текстов песен или данных пользователей.';
 }catch{
  if(current())$('health-status').textContent='Данные мониторинга временно недоступны.';
  else if(healthRequest===controller&&!same(auth,access()))protect();
 }finally{
  clearTimeout(timeout);
  if(healthRequest===controller){healthRequest=null;$('health-refresh').disabled=false}
 }
}
$('health').addEventListener('toggle',()=>{$('health').open?void refreshHealth():clearHealth()});
$('health-refresh').addEventListener('click',refreshHealth);

addEventListener('storage',()=>{if(!protect())authorize()});addEventListener('pageshow',()=>{if(!protect())authorize()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!protect())authorize()});authorize();

const sourceNames={naizust:'Naizust',teksti:'Teksti-pesen'};
let rows=[],reportRequest,reportAuth,expiryTimer;
function element(tag,value,cls){
 const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;return node;
}
function resetReport(message){
 reportRequest?.abort();reportRequest=null;reportAuth=null;clearTimeout(expiryTimer);
 rows=[];$('songs').replaceChildren();$('metrics').replaceChildren();$('report').hidden=true;$('report-status').textContent=message;
}
function filterSongs(){
 const query=$('filter').value.trim().toLowerCase(),source=$('source').value;
 const matches=rows.filter(r=>(!source||(source==='both'?r.providers.length===2:r.providers.includes(source)))&&
  [r.title,r.artist,r.id].some(v=>String(v||'').toLowerCase().includes(query)));
 const list=document.createDocumentFragment();
 for(const song of matches){
  const tr=document.createElement('tr'),info=document.createElement('td'),sources=document.createElement('td');
  info.append(element('strong',song.title||'Трек '+song.id),element('small',song.artist||'Исполнитель уточняется'));
  for(const name of song.providers)sources.append(element('span',sourceNames[name],'tag'));
  tr.append(info,element('td',song.id),sources,element('td',dateTime(song.at)));list.append(tr);
 }
 $('amount').textContent=matches.length===rows.length?String(rows.length):matches.length+' из '+rows.length;
 $('songs').replaceChildren(list);$('empty').hidden=matches.length>0;
}
function renderReport(data){
 const {checked,total,skipped,items}=data;
 if(!Number.isInteger(checked)||!Number.isInteger(total)||total<1||checked<0||checked>total||!Array.isArray(items))throw Error('invalid');
 rows=items;
 $('progress').max=total;$('progress').value=checked;
 $('progress-label').textContent='Проверено '+checked+' из '+total+' · '+(checked*100/total).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
 $('metrics').replaceChildren();
 for(const [name,count] of [['С текстом',rows.length],...Object.entries(sourceNames).map(([id,label])=>[label,rows.filter(r=>r.providers.includes(id)).length]),['На обоих сайтах',rows.filter(r=>r.providers.length===2).length]]){
  const box=element('div',name,'metric');box.append(element('strong',String(count)));$('metrics').append(box);
 }
 $('detail').textContent='В очереди '+(total-checked)+' · Пропущено по данным SDK '+skipped+' · Без подтверждения или с ошибкой '+data.failed;
 $('report-status').textContent=(checked===total?'Проверка завершена':'Обновление каждую минуту')+' · '+dateTime(data.asOf)+' МСК';
 filterSongs();$('report').hidden=false;
}
async function refreshReport(){
 const auth=access();
 if(!auth){resetReport('Для отчёта войдите в панель.');return}
 if(!same(auth,reportAuth))resetReport('Загрузка отчёта…');
 if(reportRequest)return;
 reportAuth=auth;clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>resetReport('Сессия истекла.'),Math.max(1,auth.expiry-Date.now()+1));
 const controller=new AbortController();reportRequest=controller;$('refresh').disabled=true;
 try{
  const res=await request('/admin/v1/lyrics-recovery',auth,controller.signal);
  if(controller!==reportRequest||!same(auth,access()))return;
  if(res.status===401||res.status===403){resetReport('Отчёт доступен владельцу и администраторам.');return}
  if(!res.ok)throw Error('report');
  const data=await res.json();if(controller===reportRequest&&same(auth,access()))renderReport(data);
 }catch{if(reportRequest===controller)$('report-status').textContent=$('report').hidden?'Отчёт временно недоступен. Повтор через минуту.':'Не удалось обновить отчёт. Показаны предыдущие данные.'}
 finally{if(controller===reportRequest)reportRequest=null;$('refresh').disabled=false}
}
$('filter').addEventListener('input',filterSongs);$('source').addEventListener('change',filterSongs);
$('refresh').addEventListener('click',refreshReport);
addEventListener('storage',refreshReport);addEventListener('pageshow',refreshReport);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReport()});
setInterval(()=>{if(!document.hidden)refreshReport()},60000);refreshReport();
