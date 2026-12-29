import {useEffect,useRef} from 'react';
import {journeyRoute} from './journeyRoute.mjs';
import {checkedOrigin,listId} from './activityContext.mjs';
import {api} from './catalog';
type Event={playbackId:string;trackId:string;mode:'original'|'karaoke';kind:'start'|'complete'};
type PendingEvent={event:Event;token:string|null};
const pending:PendingEvent[]=[];
let timer:ReturnType<typeof setTimeout>|undefined,flushing=false,delay=1000;
let tokenProvider:()=>string|null=()=>null;
const karaokeStartListeners=new Set<(trackId:string)=>void>();
export function subscribeKaraokeStarts(listener:(trackId:string)=>void){karaokeStartListeners.add(listener);return()=>{karaokeStartListeners.delete(listener)}}
function notifyKaraokeStarts(events:Event[]){
 const ids=new Set(events.filter(e=>e.mode==='karaoke'&&e.kind==='start').map(e=>e.trackId));
 for(const id of ids)for(const listener of karaokeStartListeners){try{listener(id)}catch{/* optional diagnostic subscribers never affect ingestion */}}
}
export function setAnalyticsTokenProvider(provider:()=>string|null){tokenProvider=provider;return()=>{if(tokenProvider===provider)tokenProvider=()=>null}}
function schedule(ms:number){if(timer!==undefined||flushing||!pending.length)return;timer=setTimeout(()=>{timer=undefined;void flush()},ms)}
async function flush(){
 if(flushing||!pending.length)return;
 flushing=true;
 const captured=pending[0]!.token;
 const batch=pending.slice(0,20).filter((_,i,items)=>items.slice(0,i+1).every(item=>item.token===captured));
 const signal=AbortSignal.timeout(15000);
 try{
  const token=captured??(await api.auth(signal)).accessToken;
  await api.analytics(batch.map(item=>item.event),token,signal);
  pending.splice(0,batch.length);delay=1000;notifyKaraokeStarts(batch.map(item=>item.event));
 }catch(e){
  const status=typeof e==='object'&&e&&'status' in e?Number(e.status):0;
  if(status===400||status===404||(status===401&&captured!==null)){pending.splice(0,batch.length);delay=1000}
  else {if(status===401)api.invalidateAuth();delay=Math.min(60000,Math.max(5000,delay*2,typeof e==='object'&&e&&'retryAfter' in e?Number(e.retryAfter)||0:0))}
 }finally{flushing=false;schedule(delay)}
}
export function enqueuePlaybackEvent(event:Event){if(pending.length>=100)return;pending.push({event,token:tokenProvider()});schedule(1000)}
if(typeof window!=='undefined')window.addEventListener('online',()=>{if(timer!==undefined){clearTimeout(timer);timer=undefined}schedule(1000)});

export type ShortcutKind='status_added'|'status_missed'|'status_unknown'|'status_unsupported'|'offer_shown'|'profile_opened'|'later'|'dismissed'|'add_requested'|'request_error'|'native_failed'|'native_added'|'observed_install'|'observed_reinstall'|'observed_removal';
export type ShortcutPlacement='device'|'exit'|'completion'|'profile';
type ShortcutEvent={eventId:string;kind:ShortcutKind;placement:ShortcutPlacement}|{eventId:string;kind:JourneyKind|'ui_click';placement:'activity'};
const productionAnalytics=()=>typeof window!=='undefined'&&['anyminus.github.io','anyminus.pages.dev','go.anyminus.ru','app.anyminus.ru'].includes(location.hostname);
function countAction(kind:JourneyKind|'ui_click'){
 if(!productionAnalytics()||shortcutPending.length>=100)return;
 try{
  // Independent UUID. Never attach the journey ID, song, query, route or account.
  shortcutPending.push({eventId:crypto.randomUUID(),kind,placement:'activity'});
  if(kind==='video_recorded'||shortcutPending.length>=20)void flushShortcuts();
  else scheduleShortcut(1000);
 }catch{/* optional */}
}
const shortcutPending:ShortcutEvent[]=[];
let shortcutTimer:ReturnType<typeof setTimeout>|undefined,shortcutFlushing=false,shortcutDelay=1000;
function scheduleShortcut(ms:number){if(shortcutTimer!==undefined||shortcutFlushing||!shortcutPending.length)return;shortcutTimer=setTimeout(()=>{shortcutTimer=undefined;void flushShortcuts()},ms)}
async function flushShortcuts(){
 if(shortcutFlushing||!shortcutPending.length)return;
 shortcutFlushing=true;const batch=shortcutPending.slice(0,20);
 try{
  const signal=AbortSignal.timeout(10000),token=(await api.auth(signal)).accessToken;
  await api.shortcutAnalytics(batch,token,signal);shortcutPending.splice(0,batch.length);shortcutDelay=1000;
 }catch(e){
  const status=typeof e==='object'&&e&&'status' in e?Number(e.status):0;
  if([400,403,404,405].includes(status)){shortcutPending.splice(0,batch.length);shortcutDelay=1000}
  else {if(status===401)api.invalidateAuth();shortcutDelay=Math.min(60000,Math.max(5000,shortcutDelay*2))}
 }finally{shortcutFlushing=false;scheduleShortcut(shortcutDelay)}
}
export function enqueueShortcutEvent(kind:ShortcutKind,placement:ShortcutPlacement){
 // Production clients only; Storybook and local development never send live measurements.
 if(typeof window==='undefined'||!productionAnalytics()||shortcutPending.length>=100)return;
 try{shortcutPending.push({eventId:crypto.randomUUID(),kind,placement});scheduleShortcut(1000)}catch{/* optional telemetry never blocks a user action */}
}
if(typeof window!=='undefined')window.addEventListener('online',()=>{if(shortcutTimer!==undefined){clearTimeout(shortcutTimer);shortcutTimer=undefined}scheduleShortcut(1000)});

if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){void flushShortcuts();void flushJourney()}
});
export const visitConsentChanged='anyminus:visit-consent-changed';
// Server owns the session clock; no local identifier, token persistence or
// background heartbeats. A return to foreground resets duration observation.
export function useSessionAnalytics(token:string|null|undefined){
 useEffect(()=>{
  if(!token||!productionAnalytics())return;
  const controller=new AbortController();let allowed=false,timer:ReturnType<typeof setTimeout>|undefined,epoch=0;
  function cancel(){epoch++;if(timer!==undefined){clearTimeout(timer);timer=undefined;}}
  async function pulse(continuous:boolean){
   if(!allowed||document.visibilityState!=='visible'||controller.signal.aborted)return;
   const n=epoch;
   try{const r=await api.productVisit(token!,continuous,AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]));if(n===epoch&&r?.accepted!==true)allowed=false;}catch{/* measurement must not block app */}
   if(n===epoch&&allowed&&!controller.signal.aborted&&document.visibilityState==='visible')timer=setTimeout(()=>{timer=undefined;void pulse(true)},60000);
  }
  async function refresh(){cancel();allowed=false;const n=epoch;
   try{const r=await api.productConsent(token!,undefined,AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]));if(n!==epoch||controller.signal.aborted)return;allowed=r?.visitsEnabled===true;if(allowed)void pulse(false)}catch{/* optional */}
  }
  function visibility(){cancel();if(document.visibilityState==='visible'){if(allowed)void pulse(false);else void refresh()}}
  window.addEventListener(visitConsentChanged,refresh);document.addEventListener('visibilitychange',visibility);
  void refresh();
  return()=>{cancel();controller.abort();window.removeEventListener(visitConsentChanged,refresh);document.removeEventListener('visibilitychange',visibility)};
 },[token]);
}


// Optional consented journey, sent in order with the captured verified token.
// The server owns consent; no device identifier or raw query is transmitted.
type JourneyKind='video_recovery_recorded'|'video_recovery_interrupted'|'video_recovery_failed'|'video_recovery_cancelled'|'video_recovery_started'|'video_recovery_ready'|'favorite_add'|'favorite_remove'|'list_favorite_add'|'list_favorite_remove'|'video_save_request'|'video_saved'|'video_save_handoff'|'video_download_accepted'|'video_download_cancel'|'video_download_unknown'|'video_download_error'|'video_telegram_request'|'video_telegram_sent'|'video_telegram_cancel'|'video_telegram_unknown'|'video_telegram_error'|'video_started'|'video_recorded'|'video_interrupted'|'video_create_click'|'mixer_open'|'artist_open'|'song_open'|'collection_open'|'playlist_open'|'search_open'|'favorites_open'|'profile_open'|'home_open'|'settings_open'|'player_open'|'video_open'|'recordings_open'|'share_open'|'track_selected'|'generation_requested'|'generation_accepted'|'generation_ready'|'generation_error'|'playback_error'|'share_copy'|'share_reported';
type ListAction='list_favorite_add'|'list_favorite_remove'|'collection_open'|'playlist_open';
type JourneyEvent={eventId:string;kind:ListAction;listId:string}|{eventId:string;kind:'track_selected'|'song_open';trackId:string;origin:string}|{eventId:string;kind:'ui_click';screen:string;control:string}|{eventId:string;kind:JourneyKind;trackId:string|null}|{eventId:string;kind:'context';device:'mobile'|'desktop'|'unknown';language:string};
const journeyPending:{event:JourneyEvent;token:string}[]=[];
let journeyAllowed:string|null=null,journeyChecking:string|null=null;
let journeyTimer:ReturnType<typeof setTimeout>|undefined,journeyBusy=false,journeyDelay=1000;
function scheduleJourney(){
 if(journeyTimer!==undefined||journeyBusy||!journeyPending.length)return;
 journeyTimer=setTimeout(()=>{journeyTimer=undefined;void flushJourney()},journeyDelay);
}
function removeJourneyBatch(batch:{event:JourneyEvent;token:string}[]){const ids=new Set(batch.map(x=>x.event.eventId));for(let i=journeyPending.length-1;i>=0;i--)if(ids.has(journeyPending[i]!.event.eventId))journeyPending.splice(i,1)}
async function flushJourney(){
 if(journeyBusy||!journeyPending.length)return;
 const token=journeyPending[0]!.token;
 // Suspend pending events while the same session's consent is being refreshed.
 if(tokenProvider()===token&&journeyChecking===token){scheduleJourney();return}
 // Never send a former account's buffered events under a replacement session.
 if(tokenProvider()!==token||journeyAllowed!==token){journeyPending.splice(0,journeyPending.findIndex(x=>x.token!==token)<0?journeyPending.length:journeyPending.findIndex(x=>x.token!==token));scheduleJourney();return}
 journeyBusy=true;const batch=journeyPending.slice(0,20).filter((_,i,a)=>a.slice(0,i+1).every(x=>x.token===token));
 try{const reply=await api.productJourney(batch.map(x=>x.event),token,AbortSignal.timeout(10000));removeJourneyBatch(batch);if(reply?.accepted!==true&&journeyAllowed===token){journeyAllowed=null;for(let i=journeyPending.length-1;i>=0;i--)if(journeyPending[i]!.token===token)journeyPending.splice(i,1)}journeyDelay=1000}
 catch(e){const status=typeof e==='object'&&e&&'status' in e?Number(e.status):0;if([400,401,403,404,405].includes(status)){removeJourneyBatch(batch);journeyDelay=1000}else journeyDelay=Math.min(60000,Math.max(5000,journeyDelay*2))}
 finally{journeyBusy=false;scheduleJourney()}
}
function queueJourney(event:JourneyEvent){
 if(typeof window==='undefined'||!productionAnalytics()||journeyPending.length>=100)return;
 const token=tokenProvider();if(!token||journeyAllowed!==token)return;
 journeyPending.push({event,token});if(event.kind==='video_recorded'||event.kind.startsWith('video_recovery_'))void flushJourney();else scheduleJourney();
}
export function enqueueJourney(kind:JourneyKind,trackId:string|null=null){
 countAction(kind);
 const numeric=trackId&&/^\d{1,20}$/.test(trackId)?trackId:null;
 // The consented server contract requires a numeric track for these actions.
 if(kind==='list_favorite_add'||kind==='list_favorite_remove'||(!numeric&&(/^(?:favorite_|video_(?:recovery_|save|download|telegram|recorded|started|interrupted))/.test(kind))))return;
 try{queueJourney({eventId:crypto.randomUUID(),kind,trackId:numeric})}catch{/* optional */}
}
export function listAction(kind:ListAction,id:string){
 countAction(kind);
 try{const key=listId(id);if(key)queueJourney({eventId:crypto.randomUUID(),kind,listId:key});
 else if(kind==='collection_open'||kind==='playlist_open')queueJourney({eventId:crypto.randomUUID(),kind,trackId:null})}catch{/* optional */}
}
export function songAction(kind:'track_selected'|'song_open',trackId:string,origin:string){
 countAction(kind);
 try{if(/^\d{1,20}$/.test(trackId))queueJourney({eventId:crypto.randomUUID(),kind,trackId,origin:checkedOrigin(origin)})}catch{/* optional */}
}
export function useJourneyContext(token:string|null|undefined,route:{page:string;id:string;author_id?:string}){
 const screenList=useRef('');
 const pendingSong=useRef<{id:string;origin:string;account:typeof token}|null>(null);
 const source=useRef<{origin:string;account:typeof token}|null>(null);
 const previousRoute=useRef<string|null>(null);
 const screenSequence=useRef(0),recordedSequence=useRef<number|null>(null);
 const screen=useRef<ReturnType<typeof journeyRoute>>(null);
 function recordScreen(){
  const item=screen.current;if(!item||!token||journeyAllowed!==token||recordedSequence.current===screenSequence.current)return;
  if(!productionAnalytics()||tokenProvider()!==token||journeyPending.length>=100)return;
  try{
   recordedSequence.current=screenSequence.current;
   if(item.kind==='song_open'&&item.trackId){
    const origin=source.current?.account===token?source.current?.origin??'unknown':'unknown';
    queueJourney({eventId:crypto.randomUUID(),kind:item.kind,trackId:item.trackId,origin});return;
   }
   const key=(item.kind==='collection_open'||item.kind==='playlist_open')?listId(screenList.current):null;
   if(key&&(item.kind==='collection_open'||item.kind==='playlist_open'))queueJourney({eventId:crypto.randomUUID(),kind:item.kind,listId:key});
   else queueJourney({eventId:crypto.randomUUID(),...item});
  }catch{/* optional */}
 }
 useEffect(()=>{
  if(!productionAnalytics()||typeof document==='undefined')return;
  function countControl(event:MouseEvent){
   if(!event.isTrusted||!(event.target instanceof Element))return;
   const control=event.target.closest('button,a[href],[role="button"],[role="tab"],[role="switch"],[role="menuitem"]');
   if(control&&!control.matches(':disabled,[aria-disabled="true"]'))countAction('ui_click');
  }
  document.addEventListener('click',countControl,true);
  return ()=>document.removeEventListener('click',countControl,true);
 },[]);
 useEffect(()=>{
  const next=journeyRoute(route),key=JSON.stringify([route.page,route.id,route.author_id]);
  const intent=pendingSong.current;pendingSong.current=null;
  source.current={origin:intent&&intent.account===token&&intent.id===route.id?intent.origin:previousRoute.current===null?'entry':'unknown',account:token};
  if(key!==previousRoute.current){screenSequence.current++;if(next)countAction(next.kind)}
  previousRoute.current=key;
  screenList.current=['playlist','public-playlist','collection'].includes(route.page)?route.id:'';
  screen.current=next;
  if(token&&token===journeyAllowed&&screen.current)recordScreen();
 },[route.page,route.id,route.author_id]);
 useEffect(()=>{if(!token)return;
  let active=true,revision=0;
  let confirmed=false;
  function rejectConsent(){
   if(journeyAllowed===token)journeyAllowed=null;
   if(journeyChecking===token)journeyChecking=null;
   for(let i=journeyPending.length-1;i>=0;i--)if(journeyPending[i]!.token===token)journeyPending.splice(i,1);
   confirmed=false;recordedSequence.current=null;pendingSong.current=null;source.current=null;
  }
  async function report(){
   if(journeyAllowed===token){pendingSong.current=null;source.current=null}
   journeyAllowed=null;journeyChecking=token!;const n=++revision;
   try{
    const c=await api.productConsent(token!,undefined,AbortSignal.timeout(10000));
    if(!active||n!==revision)return;
    if(c?.journeyEnabled!==true||tokenProvider()!==token){rejectConsent();return}
    journeyChecking=null;journeyAllowed=token!;
    if(screen.current)recordScreen();
    if(!confirmed){
     const language=(navigator.language??'').toLowerCase().split('-')[0]??'';
     queueJourney({eventId:crypto.randomUUID(),kind:'context',device:/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)?'mobile':navigator.userAgent?'desktop':'unknown',language:/^[a-z]{2,3}$/.test(language)?language:'und'});
    }
    confirmed=true;scheduleJourney();
   }catch{if(active&&n===revision)rejectConsent()}
  }
  function observeClick(event:MouseEvent){
   const current=screen.current;
   if(!current||!event.isTrusted||journeyAllowed!==token||!(event.target instanceof Element))return;
   const selector='button,a[href],summary,select,input[type="checkbox"],input[type="radio"],input[type="range"],[role="button"],[role="tab"],[role="switch"],[role="menuitem"],[role="option"],[role="slider"],[role="checkbox"]';
   const el=event.target.closest(selector);
   if(!el||el.matches(':disabled,[aria-disabled="true"]')||el.closest('[data-no-analytics],[contenteditable="true"]'))return;
   const role=el.getAttribute('role');
   const type=role&&['button','tab','switch','menuitem','option','slider','checkbox'].includes(role)?role:
    el instanceof HTMLButtonElement?'button':el instanceof HTMLAnchorElement?'link':el instanceof HTMLInputElement?(el.type==='range'?'slider':el.type):'control';
   if(!['button','link','tab','switch','menuitem','option','slider','checkbox','radio','control'].includes(type))return;
   const index=Array.prototype.indexOf.call(document.querySelectorAll(selector),el)+1;
   if(index<1||index>9999||journeyPending.length>=70)return;
   try{queueJourney({eventId:crypto.randomUUID(),kind:'ui_click',screen:current.kind,control:type+':'+index})}catch{/* optional */}
  }
  document.addEventListener('click',observeClick,true);
  void report();window.addEventListener(visitConsentChanged,report);return()=>{document.removeEventListener('click',observeClick,true);active=false;revision++;rejectConsent();window.removeEventListener(visitConsentChanged,report)};
 },[token]);
 return (id:string,origin:string)=>{if(token&&token===journeyAllowed)pendingSong.current={id,origin:checkedOrigin(origin),account:token}};
}
