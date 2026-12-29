// Only generation mutation failures open this client-side circuit. No auth,
 // song eligibility, playback or read-only status error disables other songs.
/** @param {unknown} error @param {number} [now] */
export function generationFailureDelay(error,now=Date.now()){
 if(!error||typeof error!=='object')return 0;
 const e=/** @type {{path?:string,status?:number,apiCode?:string,retryAfter?:number}} */(error);
 if(e.path!=='/demo/karaoke'&&e.path!=='/demo/queue/requeue')return 0;
 if(e.apiCode==='karaoke_generation_paused')return 0;
 if(e.apiCode==='queue_quota_exhausted'||e.apiCode==='generation_quota_exhausted'){
  const next=new Date(now);next.setUTCHours(24,0,0,0);
  return Math.max(1000,next.getTime()-now);
 }
 if(e.apiCode==='lyrics_preflight_unavailable'||e.apiCode==='external_lyrics_unavailable'||e.apiCode==='external_lyrics_not_found'||e.apiCode==='external_lyrics_beta_disabled')return 0;
 if(e.status===503||e.status===429){
  const advised=typeof e.retryAfter==='number'&&Number.isFinite(e.retryAfter)?e.retryAfter:0;
  return advised>0?Math.min(86400000,advised):e.status===429?30000:0;
 }
 return 0;
}
/** @param {number} until @param {number} [now] */
export function generationCooldownRemaining(until,now=Date.now()){
 return Number.isFinite(until)&&until>now&&until-now<=86400000?until-now:0;
}
