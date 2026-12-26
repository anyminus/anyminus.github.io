const API='https://anyminus-demo-search-dev.demo-search.workers.dev/admin/v1/recording-profiles';
function session(shared,legacy,now=Date.now()){
 try{const raw=shared===null?legacy:shared;const v=JSON.parse(raw);const expiry=Date.parse(v?.expiresAt);return typeof v?.token==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v.token)&&typeof v.expiresAt==='string'&&expiry>now&&expiry<=now+8*3600000+60000?{token:v.token,expiry}:null}catch{return null}
}
async function read(url,options){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),8000);
 try{
  const res=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',...options,signal:controller.signal});
  if(res.ok)return await res.json();
  if(res.status===409)throw Error('Профили изменены в другом окне. Загрузите их заново.');
  if(res.status===403)throw Error('Изменять профили может только владелец.');
  if(res.status===401)throw Error('Войдите в панель управления.');
  throw Error('Сервер вернул ошибку '+res.status+'.');
 }catch(err){
  if(controller.signal.aborted||err instanceof TypeError)throw Error('Нет ответа от сервера. Проверьте подключение.');
  throw err;
 }finally{clearTimeout(timer)}
}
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
 return read(API,{method:payload?'POST':'GET',headers:{Authorization:'Bearer '+auth.token,...(payload?{'Content-Type':'application/json'}:{})},body:JSON.stringify(payload)});
}
form.onreset=e=>{e.preventDefault();if(!busy){render();status.textContent='Изменения отменены.'}};
form.oninput=()=>status.textContent='Есть несохранённые изменения.';
form.onsubmit=async e=>{
 e.preventDefault();if(busy||!saved?.revision)return;
 const data=JSON.parse(JSON.stringify(saved));
 for(const [mode,p] of Object.entries(data.profiles))for(const key of Object.keys(p)){
  const input=form.elements.namedItem(mode+'-'+key);
  p[key]=input.disabled?null:input.type==='checkbox'?input.checked:input.valueAsNumber;
 }
 busy=form.inert=true;status.textContent='Сохраняем…';
 try{saved=await request(data);render();status.textContent='Оба профиля сохранены.'}
 catch(err){status.textContent=err.message}
 finally{busy=form.inert=false}
};
const retry=document.querySelector('#retry');
async function load(){
 retry.hidden=true;
 form.hidden=true;
 status.textContent='Загружаем настройки…';
 try{
  saved=await request();
  if(!saved?.revision)throw Error('Сервер не подтвердил версию профилей.');
  render();
  form.inert=false;
  form.hidden=false;
  status.textContent='';
 }catch(error){
  status.textContent=error.message;
  try{
   const profiles=await read(new URL('/v1/recording-profiles',API));
   saved={profiles};
   render();
   form.inert=true;
   form.hidden=false;
   status.textContent+=' Показаны действующие настройки только для чтения.';
  }catch{}
  retry.hidden=false;
 }
}
retry.onclick=load;
void load();
