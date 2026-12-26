import {TELEGRAM_BOT_URL} from './publicLinks.mjs';
import {parseShareNavigation} from './share-navigation.mjs';
// Reserved non-v4 namespace keeps existing 32-hex ledger and queue keys intact.
const shortPrefix='fa8c0000000000000000';
/** @param {string} code */
function publicCode(code){
 if(!code.startsWith(shortPrefix))return code;
 return btoa(String.fromCharCode(...(code.slice(20).match(/../g)??[]).map(pair=>parseInt(pair,16)))).replaceAll('+','-').replaceAll('/','_');
}
/** @param {string} code */
function ledgerCode(code){
 if(code.length!==8)return code;
 return shortPrefix+Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
}
// Public navigation and strict validation of the server-issued sharing contract.
export const plainAppShareUrl=TELEGRAM_BOT_URL+'?startapp';
/** @param {unknown} value */
export function parseTrackedShareStart(value){
 const m=typeof value==='string'?/^sh1_([0-9a-f]{32}|[A-Za-z0-9_-]{8})(?:_t_(\d{1,20}))?$/.exec(value):null;
 if(m)return {code:ledgerCode(m[1]),trackId:m[2]??null,.../** @type {{navigation?:string}} */({})};
 const n=typeof value==='string'&&value.length<=512?/^sh2_([0-9a-f]{32}|[A-Za-z0-9_-]{8})_(am1_[A-Za-z0-9_-]+)$/.exec(value):null;
 const route=n?parseShareNavigation(n[2]):null;
 return n&&route?{code:ledgerCode(n[1]),trackId:route.trackId,navigation:n[2]}:null;
}
/** @param {unknown} value */
export function isTrackedShareLaunch(value){
 // This is only a reporting eligibility check, not attribution. The backend
 // must verify Telegram initData and resolve an active registered campaign.
 const wrapped=typeof value==='string'&&/^am1_campaign_(?:instagram|telegram|vk|youtube|tiktok|unknown)_([a-z][a-z0-9_-]{1,11})$/.exec(value);
 if(wrapped)value=wrapped[1];
 const alias=typeof value==='string'&&/^[a-z][a-z0-9_-]{1,11}$/.test(value)&&!['home','profile','start','promo','track','artist','playlist','share','sh1','sh2','am1','direct'].includes(value.split('_',1)[0]);
 return value==='1'||alias||parseTrackedShareStart(value)!==null;
}
/** @param {string} code @param {string|null} [trackId] @param {string|null} [navigation] */
export function trackedShareUrl(code,trackId=null,navigation=null){
 if(!/^[0-9a-f]{32}$/.test(code)||!(trackId===null||typeof trackId==='string'&&/^\d{1,20}$/.test(trackId)))return null;
 if(navigation!==null){const route=parseShareNavigation(navigation);return route&&route.trackId===trackId?TELEGRAM_BOT_URL+'?startapp=sh2_'+publicCode(code)+'_'+navigation:null;}
 return TELEGRAM_BOT_URL+'?startapp=sh1_'+publicCode(code)+(trackId===null?'':'_t_'+trackId);
}
/** @param {string|null} [trackId] @param {string|null} [navigation] */
export function plainShareUrl(trackId=null,navigation=null){const route=parseShareNavigation(navigation);if(route&&route.trackId===trackId)return TELEGRAM_BOT_URL+'?startapp='+navigation;return trackId&&/^\d{1,20}$/.test(trackId)?TELEGRAM_BOT_URL+'?startapp=track_'+trackId:plainAppShareUrl;}
/** @param {any} value @param {string|null} [trackId] @param {number} [now] @param {string|null} [navigation] */
export function normalizePreparedShare(value,trackId=null,now=Date.now(),navigation=null){
 if(!value||typeof value.code!=='string')return null;
 const url=trackedShareUrl(value.code,trackId,navigation);
 // Accept the exact legacy server URL during staggered deployment, but never emit it.
 if(!url)return null;
 const legacy=navigation===null&&value.url===url+'&mode=fullscreen';
 if(value.url!==url&&!legacy)return null;
 // A previously prepared Telegram message may embed the old URL; do not send it.
 const validId=!legacy&&typeof value.messageId==='string'&&value.messageId.length>0&&value.messageId.length<=256&&Number.isSafeInteger(value.expiresAt)&&value.expiresAt>now/1000;
 const storyMediaUrl=!legacy?validStoryMediaUrl(value.storyMediaUrl):null;
 return {code:value.code,url,messageId:validId?value.messageId:null,expiresAt:validId?value.expiresAt:null,...(storyMediaUrl?{storyMediaUrl}:{})};
}
/** @param {unknown} value @returns {string|null} */
export function validStoryMediaUrl(value){
 if(typeof value!=='string')return null;
 try{const u=new URL(value);return u.origin==='https://anyminus.github.io'&&!u.username&&!u.password&&!u.search&&!u.hash&&(u.pathname.startsWith('/app/')||u.pathname==='/story-v1.jpg')&&/\.(jpg|mp4)$/i.test(u.pathname)?u.href:null}catch{return null}
}
/** @typedef {{platform?:string,downloadFile?:(params:{url:string,file_name:string},callback?:(accepted:boolean)=>void)=>void,shareToStory?:(mediaUrl:string,params:{text:string,widget_link:{url:string,name:string}})=>void,shareMessage?:(id:string,callback:(sent:boolean)=>void)=>void,openTelegramLink?:(url:string)=>void,isVersionAtLeast?:(version:string)=>boolean}} NativeShare */
/** @returns {NativeShare|undefined} */
export function nativeShareClient(){return typeof window==='undefined'?undefined:/** @type {Window & {Telegram?:{WebApp?:NativeShare}}} */(window).Telegram?.WebApp;}
/** @param {NativeShare|undefined} native */
export function supportsPreparedShare(native){try{return typeof native?.shareMessage==='function'&&native.isVersionAtLeast?.('8.0')!==false;}catch{return false;}}

/** @param {NativeShare|undefined} native @param {unknown} media */
export function supportsStoryShare(native,media){try{return !!validStoryMediaUrl(media)&&typeof native?.shareToStory==='function'&&native.isVersionAtLeast?.('7.8')!==false}catch{return false}}
/** Opens the editor, not evidence that a Story was posted. @param {NativeShare|undefined} native @param {string} media @param {string} url */
export function requestStoryEditor(native,media,url){
 if(!supportsStoryShare(native,media))return false;
 try{
  const link=new URL(url);
  if(link.origin!=='https://t.me'||link.pathname!==new URL(TELEGRAM_BOT_URL).pathname||!parseTrackedShareStart(link.searchParams.get('startapp'))||link.searchParams.size!==1||link.hash||link.username||link.password)return false;
  const caption='AnyMinus Karaoke\n'+url;
  native.shareToStory(media,{text:[...caption].length<=200?caption:'AnyMinus Karaoke',widget_link:{url,name:'AnyMinus Karaoke'}});return true;
 }catch{return false}
}
/** @param {Pick<Navigator,'share'|'canShare'>} nav @param {File|null|undefined} file @param {string} url */
export function canShareVideoLink(nav,file,url){
 try{return !!file&&file.type.startsWith('video/')&&file.size>0&&typeof nav.share==='function'&&typeof nav.canShare==='function'&&nav.canShare({files:[file],url})}catch{return false}
}

/** @param {'mini'|'checking'|'browser'} surface @param {boolean} authenticated
 * @param {string|null} preparedUrl @param {string|null} trackId @param {string|null} navigation */
export function invitationCandidate(surface,authenticated,preparedUrl,trackId,navigation){
 if(surface==='checking')return null;
 if(authenticated)return preparedUrl;
 return surface==='browser'?plainShareUrl(trackId,navigation):null;
}

/** Choose a complete launch envelope. Only Core can authenticate it.
 * @param {string} fragment @param {string} sdk */
export function selectMiniEnvelope(fragment,sdk){
 if(!sdk||!fragment||fragment===sdk)return sdk||fragment;
 const a=new URLSearchParams(fragment), b=new URLSearchParams(sdk);
 if(b.get('start_param')||!/^[A-Za-z0-9_-]{1,512}$/.test(a.get('start_param')||''))return sdk;
 for(const p of [a,b]){
  if(['user','auth_date','hash'].some(k=>p.getAll(k).length!==1)||!p.get('hash')||!/^\d{10}$/.test(p.get('auth_date')||''))return sdk;
 }
 if(a.getAll('start_param').length!==1||Number(a.get('auth_date'))<=Number(b.get('auth_date')))return sdk;
 try{
  const id=JSON.parse(a.get('user')||'null').id;
  if(Number.isSafeInteger(id)&&id>0&&id===JSON.parse(b.get('user')||'null').id)return fragment;
 }catch{/* malformed input stays with the SDK */}
 return sdk;
}
