import {API,session} from '../performance/metrics.js';
const $=s=>document.querySelector(s), form=$('form'),input=$('input');
function access(){let shared=null,legacy=null;try{shared=localStorage.getItem('anyminus.panel.shared-session.v2')}catch{}try{legacy=sessionStorage.getItem('anyminus.panel.session.v1')}catch{}return session(shared,legacy)}
let offset=0,request;
const fmt=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
async function refresh(skip=0){
 request?.abort();
 const r=request=new AbortController();
 const status=$('[role=status]');
 $('#metrics').replaceChildren();$('tbody').replaceChildren();
 $('#prev').disabled=$('#next').disabled=true;
 status.textContent='Загрузка…';
 try{
  const auth=access();
  if(!auth){status.textContent='Войдите в основную панель.';return}
  const url=new URL('stars',API);
  url.searchParams.set('skip',String(skip));
  if(input.value)url.searchParams.set('uid',input.value);
  const response=await fetch(url,{headers:{Authorization:'Bearer '+auth.token},credentials:'omit',cache:'no-store',redirect:'error',signal:r.signal});
  if(!response.ok)throw Error();
  const data=await response.json();
  if(r.signal.aborted)return;
  offset=skip;
  for(const [label,key,unit] of [['Сегодня','today',' ★'],['В этом месяце','month',' ★'],['Всего','total',' ★'],['Участники','people',''],['Средний донат','average',' ★'],['Повторные платежи','repeat','%'],['Конверсия','conversion','%']]){
   const line=document.createElement('p');
   line.textContent=label+' · '+(data[key]==null?'—':data[key].toLocaleString('ru-RU')+unit);
   $('#metrics').append(line);
  }
  for(const row of data.history){
   const tr=$('tbody').insertRow();
   tr.insertCell().textContent=fmt.format(new Date(row.paid));
   const b=document.createElement('button');b.textContent=row.actor;b.onclick=()=>{input.value=row.actor;refresh()};
   tr.insertCell().append(b);
   tr.insertCell().textContent=row.amount;
   tr.insertCell().textContent=row.refunded?'Возврат '+fmt.format(new Date(row.refunded)):'Оплачен';
  }
  status.textContent=data.history.length?'':'Нет операций';
  $('#prev').disabled=!offset;$('#next').disabled=data.history.length<50;
 }catch{if(!r.signal.aborted)status.textContent='Отчёт недоступен. Проверьте права администратора.'}
}
form.onsubmit=e=>{e.preventDefault();refresh()};
form.onreset=()=>setTimeout(()=>refresh(),0);
$('#prev').onclick=()=>refresh(offset-50);
$('#next').onclick=()=>refresh(offset+50);
refresh();
