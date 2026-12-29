export type LyricsResult='found'|'not_found'|'TEXT'|'LRC';
export function subscribeLyrics(ids:string[],origin:string,ticket:(ids:string[],signal:AbortSignal)=>Promise<string>,update:(id:string,state:LyricsResult,eligible?:boolean)=>void,retrying?:(id:string)=>void,delayed?:(ids:string[])=>void){
 const controller=new AbortController();
 const groups=new Set<()=>void>();
 for(let i=0;i<ids.length;i+=50){
  const remaining=new Set(ids.slice(i,i+50));
  let socket:WebSocket|undefined,attempt=0,timer:ReturnType<typeof setTimeout>,last=0,progress=0;
  const retry=()=>{
   if(!controller.signal.aborted&&remaining.size)timer=setTimeout(connect,Math.min(65000,3000*2**attempt++));
  };
  async function connect(){
   try{
    const token=await ticket([...remaining],AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]));
    if(controller.signal.aborted)return;
    const url=new URL('/demo/notifications/ws',origin);url.protocol='wss:';
    const ws=new WebSocket(url.toString(),['anyminus.lyrics.v1',token]);
    socket=ws;last=progress=Date.now();
    ws.onmessage=event=>{
     if(controller.signal.aborted||socket!==ws||typeof event.data!=='string'||event.data.length>200)return;
     last=Date.now();
     if(event.data==='pong')return;
     try{
      const {type,trackId,state,eligible}=JSON.parse(event.data);
      if(type==='lyrics.retry'&&remaining.has(trackId)){retrying?.(trackId);return}
      if(type!=='lyrics.status'||!['found','not_found','TEXT','LRC'].includes(state)||!remaining.delete(trackId))return;
      progress=Date.now();attempt=0;
      if(state==='found'&&typeof eligible==='boolean')update(trackId,state,eligible);
      else update(trackId,state);
      if(!remaining.size){clearInterval(heartbeat);ws.close()}
     }catch{}
    };
    ws.onclose=()=>{socket=undefined;retry()};
   }catch{retry()}
  }
  // A live socket may keep replying pong without delivering a track result.
  const refresh=setTimeout(()=>{
   if(!remaining.size||controller.signal.aborted)return;
   for(const id of remaining)retrying?.(id);
   if(socket&&socket.readyState<=1)socket.close();
  },32000);
  const deadline=setTimeout(()=>{
   if(remaining.size&&!controller.signal.aborted){
    delayed?.([...remaining]);
    // Allow late delivery. A pong alone cannot extend the progress deadline.
   }
  },75000);
  const heartbeat=setInterval(()=>{
   if(!socket)return;
   if(Date.now()-last>65000||Date.now()-progress>90000)socket.close();
   else if(socket.readyState===1)socket.send('ping');
  },25000);
  timer=setTimeout(connect,i*4);
  groups.add(()=>{clearTimeout(refresh);clearTimeout(deadline);clearInterval(heartbeat);clearTimeout(timer);socket?.close()});
 }
 return ()=>{controller.abort();for(const stop of groups)stop()};
}

// Only a confirmed response from the current subscription can hide a discovery row.
export function hideMissingSong(page:string,confirmed:boolean,track:{
 providerLyricsFormat?:string|null;lyricsFormat?:string|null;pairOperationId?:string|null;
 externalLyricsTextFound?:boolean|null;
}){
 return confirmed&&['search','artist','collection','public-playlist'].includes(page)
  &&track.providerLyricsFormat==='NONE'&&!track.pairOperationId
  &&track.lyricsFormat!=='TEXT'&&track.lyricsFormat!=='LRC'
  &&track.externalLyricsTextFound===false;
}

export type RequestResult={state:LyricsResult;eligible?:boolean;checkedAt?:number};
export function playlistResult(row:Record<string,unknown>,id:string):RequestResult|undefined{
 if(row.providerTrackId!==id||row.providerLyricsFormat!=='NONE'||row.karaokeStatus||row.pairOperationId||
    typeof row.externalLyricsTextFound!=='boolean'||typeof row.externalLyricsEligible!=='boolean')return;
 return {state:row.externalLyricsTextFound?'found':'not_found',eligible:row.externalLyricsTextFound&&row.externalLyricsEligible,checkedAt:Date.now()};
}
export function freshResult(result?:RequestResult){
 return result?.checkedAt!==undefined&&Date.now()-result.checkedAt>=300000?undefined:result;
}
export function requestLyricsFields(result?:RequestResult){
 if(!result)return undefined;
 const {state,eligible}=result;
 if(state==='LRC'||state==='TEXT')return {providerLyricsFormat:state} as const;
 return {providerLyricsFormat:'NONE' as const,externalLyricsTextFound:state==='found',externalLyricsEligible:state==='found'&&eligible===true};
}
export function allowRequestedExternal(track:{externalLyricsTextFound?:boolean;externalLyricsEligible?:boolean},result?:RequestResult){
 return result?.state==='found'&&result.eligible===true&&track.externalLyricsTextFound===true&&track.externalLyricsEligible===true;
}

// Keep already subscribed groups alive when more metadata arrives.
export function incrementalLyrics(start:(ids:string[])=>()=>void){
 const known=new Set<string>(),pending=new Set<string>(),stops=new Set<()=>void>();
 let timer:ReturnType<typeof setTimeout>|undefined;
 function flush(){
  timer=undefined;
  const ids=[...pending];pending.clear();
  if(ids.length)stops.add(start(ids));
 }
 return {
  add(ids:string[]){
   for(const id of ids)if(!known.has(id)){known.add(id);pending.add(id)}
   if(pending.size&&timer===undefined)timer=setTimeout(flush,stops.size?500:40);
  },
  stop(){clearTimeout(timer);for(const stop of stops)stop();stops.clear();pending.clear()}
 };
}

export function needsListLookup(result:RequestResult|undefined,inbox:boolean){
 // An explicit inbox visit refreshes admission after an administrator update.
 return inbox||!freshResult(result);
}
