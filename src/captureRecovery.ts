// A live track can still be muted by WebKit. Never start the encoder on silent input.
export function captureReady(stream:MediaStream){
 const active=(track?:MediaStreamTrack)=>track?.readyState==='live'&&track.enabled&&!track.muted;
 return active(stream.getAudioTracks()[0])&&active(stream.getVideoTracks()[0]);
}
export class CaptureStalled extends Error {}
export async function awaitCapture(stream:MediaStream,video:HTMLVideoElement,valid:()=>boolean,draw:()=>boolean){
 const deadline=performance.now()+8000;
 let resumed=false;
 while(valid()){
  if(captureReady(stream)&&video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0&&draw())return true;
  if(performance.now()>=deadline)throw new CaptureStalled();
  if(video.paused&&!resumed){resumed=true;void video.play().catch(()=>{});}
  await new Promise<void>(resolve=>window.setTimeout(resolve,50));
 }
 return false;
}

// getUserMedia cannot be aborted. Dispose of late streams on timeout or cancellation.
export async function reopenCapture(constraints:MediaStreamConstraints,valid:()=>boolean){
 let expired=false;
 let timer:number|undefined;
 const pending=navigator.mediaDevices.getUserMedia(constraints).then(stream=>{
  if(!expired&&valid())return stream;
  stream.getTracks().forEach(t=>t.stop());
  return null;
 });
 try{
  return await Promise.race([pending,new Promise<never>((_,reject)=>{
   timer=window.setTimeout(()=>reject(new CaptureStalled()),8000);
  })]);
 }finally{expired=true;clearTimeout(timer);}
}
