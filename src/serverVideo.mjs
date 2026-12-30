const partSize=16*1024*1024;
function wait(signal){
 return new Promise((resolve,reject)=>{
  const finish=()=>{signal.removeEventListener('abort',cancel);resolve()};
  const timer=setTimeout(finish,3000);
  function cancel(){clearTimeout(timer);reject(signal.reason)}
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted)cancel();
 });
}

// No bytes leave the device unless the authenticated bridge accepts the job.
export async function serverVideo(call,file,ms,token,signal,progress){
 signal.throwIfAborted();
 if(!file.size||file.size>180*1024*1024||!Number.isFinite(ms)||ms<1||ms>905000)throw Error('invalid_input');
 const {id}=await call({action:'begin',size:file.size,ms:Math.round(ms)},undefined,token,signal);
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('invalid_job');
 let done=false;
 try{
  for(let offset=0;offset<file.size;offset+=partSize){
   signal.throwIfAborted();
   const part=file.slice(offset,offset+partSize,file.type);
   await call({action:'part',id,offset},part,token,signal);
   progress(Math.floor((offset+part.size)*80/file.size));
  }
  for(;;){
   await wait(signal);
   const blob=await call({action:'result',id},undefined,token,signal);
   if(!blob)continue;
   if(blob.type!=='video/mp4'||blob.size>30000000||blob.size<16||await blob.slice(4,8).text()!=='ftyp')throw Error('invalid_video');
   signal.throwIfAborted();
   done=true;
   return new File([blob],'AnyMinus.mp4',{type:'video/mp4'});
  }
 }finally{
  if(!done)void call({action:'cancel',id},undefined,token,new AbortController().signal).catch(()=>{});
 }
}
