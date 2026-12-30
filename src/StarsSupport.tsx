import {t as trUi,getLanguage} from './i18n.mjs';
import {createPortal} from 'react-dom';
import {useEffect,useRef,useState} from 'react';
import {origin} from './catalog';
import {BottomSheet,SettingsLink,IconButton} from './design-system';
import './interface-templates/default/styles/stars.css';

type InvoiceApp={openInvoice?:(url:string,done:(status:string)=>void)=>void;isVersionAtLeast?:(version:string)=>boolean};
type Result={id?:string;url?:string;total?:number;confirmed?:boolean};
const presets=[10,25,50,100,250,500,1000,2500];
function Star({hero=false}:{hero?:boolean}){
 return <span aria-hidden="true" className={hero?'am-gold am-hero':'am-gold'}><i/></span>;
}
export function canDonate(){
 const app=(window as unknown as {Telegram?:{WebApp?:InvoiceApp}}).Telegram?.WebApp;
 return !!app?.openInvoice&&app.isVersionAtLeast?.('6.1')!==false;
}
export function publicDonationId(page:string,id:string){
 if(!id||!['artist','collection','public-playlist'].includes(page))return;
 const encoded=btoa(String.fromCharCode(...new TextEncoder().encode(id.slice(0,100)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 return encoded.length<=64?encoded:undefined;
}
export function StarsSupport({token,source,trackId,compact=false,disabled=false}:{token:string;source?:string;trackId?:string;compact?:boolean;disabled?:boolean}){
 const [host,setHost]=useState<HTMLElement|null>(null);
 const tg=(window as unknown as {Telegram?:{WebApp?:InvoiceApp}}).Telegram?.WebApp;
 const [visible,show]=useState(false),[amount,setAmount]=useState('100'),[custom,setCustom]=useState(false);
 const [total,setTotal]=useState<number|null>(null),[message,note]=useState(''),[phase,setPhase]=useState<'choose'|'busy'|'pending'|'done'>('choose');
 const order=useRef<Promise<Result>|null>(null),alive=useRef(false),lock=useRef(false);
 const n=Number(amount),valid=Number.isInteger(n)&&n>=1&&n<=10000;
 async function call(op:string,id?:string,value?:number):Promise<Result>{
  const r=await fetch(new URL('/v1/profile/stars',origin),{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op,id,amount:value,...(op==='invoice'?{source,trackId,locale:getLanguage()}:{})}),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('stars');
  return r.json();
 }
 useEffect(()=>{
  alive.current=true;
  let active=true;
  if(!compact)void call('status').then(x=>{if(active)setTotal(x.total??0)}).catch(()=>{});
  return ()=>{active=false;alive.current=false};
 },[token,compact]);
 function start(){
  if(phase!=='pending'){
   setPhase('choose');note('');setCustom(false);setAmount('100');
   order.current=call('open').catch(()=>({}));
  }
  show(true);
 }
 async function verify(id:string){
  if(lock.current)return;
  lock.current=true;setPhase('pending');note(trUi('Ждём подтверждения Telegram…'));
  try{
   for(const delay of [0,1000,2000,4000,6000]){
    await new Promise(resolve=>setTimeout(resolve,delay));
    if(!alive.current)return;
    const x=await call('status',id);
    if(x.confirmed){setTotal(x.total??0);setPhase('done');note('');return}
   }
  }catch{}finally{lock.current=false}
  note(trUi('Подтверждения пока нет. Если звёзды списаны, не платите повторно. Помощь в боте — /paysupport.'));
 }
 async function pay(){
  if(!valid||lock.current||!tg?.openInvoice)return;
  lock.current=true;setPhase('busy');note('');
  try{
   const id=(await (order.current??call('open'))).id;
   if(!id)throw Error();
   order.current=Promise.resolve({id});
   const x=await call('invoice',id,n);
   if(!alive.current)return;
   if(!x.url)throw Error();
   tg.openInvoice(x.url,status=>{
    lock.current=false;
    if(!alive.current)return;
    if(status==='paid'||status==='pending'){void verify(id);return}
    order.current=null;setPhase('choose');
    note(status==='cancelled'?'':trUi('Оплата не прошла. Проверьте историю Telegram Stars.'));
   });
  }catch{lock.current=false;order.current=null;setPhase('choose');note(trUi('Не удалось открыть счёт. Попробуйте позже.'))}
 }
 if((!compact&&total===null)||!tg?.openInvoice||tg.isVersionAtLeast?.('6.1')===false)return null;
 function renderSheet(sheet:React.ReactElement){return compact&&host?createPortal(<div className="am-star-overlay">{sheet}</div>,host):sheet}
 return <>
  {compact?<IconButton label={trUi('Поддержать AnyMinus')} disabled={disabled} aria-haspopup="dialog" onClick={e=>{
    setHost(e.currentTarget.closest<HTMLElement>('.recording-result-screen, .karaoke-screen')??e.currentTarget.closest('main')?.parentElement??document.body);
    start();
  }}><Star/></IconButton>:<SettingsLink icon={<Star/>} label={trUi('Поддержать AnyMinus')} value={total?total.toLocaleString(getLanguage())+' ★':undefined} onClick={start}/>}
  {visible&&renderSheet(<BottomSheet label={trUi('Поддержать AnyMinus')} onClose={()=>{if(phase!=='busy')show(false)}}>
   <div className={'am-stars '+phase}>
    <button className="am-close" aria-label={trUi('Закрыть')} disabled={phase==='busy'} onClick={()=>show(false)}>×</button>
    <Star hero/>
    <h2>{phase==='done'?trUi('Спасибо за поддержку!'):phase==='pending'?trUi('Проверяем платёж'):trUi('Поддержать AnyMinus')}</h2>
    {phase==='done'?<><p>{trUi('Вы отправили {amount} ★. Спасибо, что помогаете нам развивать бесплатное караоке!').replace('{amount}',n.toLocaleString(getLanguage()))}</p>
     <button className="am-pay" onClick={()=>show(false)}>{trUi('Продолжить')}</button></>:phase==='pending'?<>
     <p role="status">{message}</p><button className="am-pay" onClick={async()=>{const id=(await order.current)?.id;if(id)void verify(id)}}>{trUi('Проверить ещё раз')}</button></>:<>
     <p>{trUi('Мы делаем бесплатное караоке. Ваши звёзды помогают оплачивать серверы и обработку песен нейросетями.')}</p>
     <fieldset disabled={phase==='busy'} aria-label={trUi('Количество звёзд')}>
      {presets.map(v=><button key={v} aria-pressed={!custom&&n===v} onClick={()=>{setCustom(false);setAmount(String(v))}}><Star/>{v.toLocaleString(getLanguage())}</button>)}
      <button aria-pressed={custom} onClick={()=>{setCustom(true);setAmount('')}}>{trUi('Другая')}</button>
     </fieldset>
     {custom&&<input autoFocus aria-label={trUi('Своя сумма от 1 до 10 000 звёзд')} inputMode="numeric" placeholder={trUi('От 1 до 10 000 ★')} value={amount} disabled={phase==='busy'} onChange={e=>setAmount(e.target.value.replace(/\D/g,'').slice(0,5))}/>}
     {custom&&amount&&!valid&&<p role="alert">{trUi('Введите от 1 до 10 000 звёзд.')}</p>}
     {message&&<p role="alert">{message}</p>}
     <button className="am-pay" disabled={!valid||phase==='busy'} onClick={pay}>{phase==='busy'?trUi('Открываем Telegram…'):valid?trUi('Поддержать на ')+n.toLocaleString(getLanguage())+' ★':trUi('Укажите сумму')}</button>
     <small>{trUi('Разовая поддержка без подписки и привилегий.')}<br/>{trUi('Сумму вы подтвердите в Telegram.')}</small>
    </>}
   </div>
  </BottomSheet>)}
 </>;
}