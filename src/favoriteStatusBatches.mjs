// A single background pass, with at most one bounded automatic cooldown.
// A failed/skipped ID is not a successful empty result.
const batchSize=20;
const maxAutoWait=60000;
/** @param {number} ms @param {AbortSignal} signal */
export function waitForFavoriteStatus(ms,signal){
 return new Promise(resolve=>{
  if(signal.aborted){resolve(false);return}
  const done=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);resolve(!signal.aborted)};
  const cancel=()=>done();
  const timer=setTimeout(done,ms);
  signal.addEventListener('abort',cancel,{once:true});
 });
}
/** @param {string[]} ids @param {AbortSignal} signal @param {(ids:string[],signal:AbortSignal)=>Promise<any>} read @param {(ids:string[],data:any)=>void} onSuccess @param {(ms:number,signal:AbortSignal)=>Promise<boolean>} [wait] */
export async function readFavoriteStatusBatches(ids,signal,read,onSuccess,wait=waitForFavoriteStatus){
 let retried=false;
 for(let i=0;i<ids.length&&!signal.aborted;){
  const batch=ids.slice(i,i+batchSize);
  try{
   const data=await read(batch,signal);
   if(signal.aborted)return {complete:false,retryAt:0};
   onSuccess(batch,data);i+=batch.length;
  }catch(error){
   if(signal.aborted)return {complete:false,retryAt:0};
   if(error?.status!==429)return {complete:false,retryAt:0};
   const advertised=Number(error.retryAfter);
   const delay=Number.isFinite(advertised)&&advertised>0?Math.max(1000,advertised):30000;
   if(retried||delay>maxAutoWait)return {complete:false,retryAt:Date.now()+delay};
   retried=true;
   if(!await wait(delay,signal))return {complete:false,retryAt:0};
  }
 }
 return {complete:!signal.aborted,retryAt:0};
}
