import {API,session} from '../performance/metrics.js';
const form=document.querySelector('form'),status=document.querySelector('[role=status]');
const fields=[
 ['Громкость в записи'],['music','Музыка в записи',0,100,'%'],['voice','Голос в записи',0,100,'%'],
 ['Автоматическая обработка'],['smart','Автоматический баланс вокала'],['offsetDb','Вокал относительно музыки',-6,6,'dB'],['mastering','Автоматический мастеринг видео'],['smartLatency','Измерять задержку перед записью'],
 ['Эффекты голоса'],['boostDb','Усиление голоса',0,12,'dB'],['echo','Эхо',0,100,'%'],['reverb','Реверберация',0,100,'%']
];
let saved,busy=false;
function render(){
 const columns=document.getElementById('columns');columns.replaceChildren();
 for(const [mode,title] of [['headphones','В наушниках'],['speaker','Без наушников']]){
  const section=document.createElement('section');columns.append(section);
  function add(tag,text){const el=document.createElement(tag);el.textContent=text;section.append(el);return el}
  add('h2',title);
  for(const [key,label,min,max,unit] of fields){
   if(!label){add('h3',key);continue}
   const value=saved.profiles[mode][key],row=add('label',label),input=document.createElement('input');
   input.name=mode+'-'+key;row.append(input);
   if(unit){
    Object.assign(input,{type:'number',min,max,step:1,required:true,value:value??10});
    const hint=document.createElement('small');hint.textContent=unit;input.before(hint);
    if(['echo','reverb'].includes(key)){
     const keep=document.createElement('input');keep.type='checkbox';keep.checked=input.disabled=value===null;
     keep.onchange=()=>input.disabled=keep.checked;
     add('label','Сохранить значение пользователя').append(keep);
    }
   }else{input.type='checkbox';input.checked=value}
  }
 }
}
async function request(payload){
 const auth=session(localStorage.getItem('anyminus.panel.shared-session.v2'),sessionStorage.getItem('anyminus.panel.session.v1'));
 if(!auth)throw Error('Войдите в панель управления и откройте страницу заново.');
 const res=await fetch(new URL('recording-profiles',API),{method:payload?'POST':'GET',cache:'no-store',credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+auth.token,...(payload?{'Content-Type':'application/json'}:{})},body:JSON.stringify(payload)});
 if(res.status===409)throw Error('Профили уже изменены. Обновите страницу перед повторным сохранением.');
 if(res.status===403)throw Error('Изменять профили может только владелец.');
 if(!res.ok)throw Error('Не удалось подтвердить настройки. Проверьте вход в панель и обновите страницу.');
 return res.json();
}
form.onreset=e=>{e.preventDefault();if(!busy){render();status.textContent='Изменения отменены.'}};
form.oninput=()=>status.textContent='Есть несохранённые изменения.';
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 const data=structuredClone(saved);
 for(const [mode,p] of Object.entries(data.profiles))for(const key of Object.keys(p)){
  const input=form.elements.namedItem(mode+'-'+key);
  p[key]=input.disabled?null:input.type==='checkbox'?input.checked:input.valueAsNumber;
 }
 busy=form.inert=true;status.textContent='Сохраняем…';
 try{saved=await request(data);render();status.textContent='Оба профиля сохранены.'}
 catch(err){status.textContent=err.message}
 finally{busy=form.inert=false}
};
try{saved=await request();render();form.hidden=false;status.textContent=''}catch(err){status.textContent=err.message}
