// Telegram can call the boolean callback before dispatching shareMessageFailed.
export function sendPrepared(sdk,id,signal){
 return new Promise((resolve,reject)=>{
  let settled=false,grace;
  const timer=setTimeout(()=>finish(null),60000);
  function finish(value,reason=''){
   if(settled)return;
   settled=true;
   clearTimeout(timer);clearTimeout(grace);
   signal.removeEventListener('abort',abort);
   try{sdk.offEvent?.('shareMessageFailed',failed)}catch{}
   if(reason)reject(new Error(reason));else resolve(value);
  }
  function failed(event){
   const code=event?.error;
   if(code==='USER_DECLINED')finish(false);
   else finish(null,code==='MESSAGE_SEND_FAILED'?'send_failed':code==='MESSAGE_EXPIRED'?'expired':'telegram_error');
  }
  function abort(){finish(null,'aborted')}
  if(signal.aborted)return abort();
  signal.addEventListener('abort',abort,{once:true});
  try{
   if(sdk.offEvent&&sdk.onEvent)sdk.onEvent('shareMessageFailed',failed);
   sdk.shareMessage(id,ok=>{
    if(settled)return;
    if(ok===true)finish(true);
    else if(ok===false)grace=setTimeout(()=>finish(null),150);
    else finish(null);
   });
  }catch{finish(null,'native_exception')}
 });
}

export function classifyTransfer(error){
 if(error?.name==='TimeoutError')return 'timeout';
 if(error?.status===0||error instanceof TypeError)return 'network';
 if(error?.status===413)return 'size';
 if(error?.status===415)return 'codec';
 return error?.status>=400?'rejected':'upload';
}

export function reportIncident(send,operation,reason,platform){
 const body={operation,reason,platform:/^android/.test(platform)?'android':platform==='ios'?'ios':'other'};
 console.warn('recording_incident',body);
 if(!send)return;
 // No raw exception, user ID, filename or launch URL crosses this boundary.
 const deliver=()=>Promise.resolve().then(()=>send(body)).catch(()=>console.warn('incident_delivery_failed'));
 if(navigator.onLine===false)window.addEventListener('online',deliver,{once:true});
 else void deliver();
}
