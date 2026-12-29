import {useCallback,useEffect,useRef,useState} from 'react';
import {api,isTrackId,type LiveTrack} from './catalog';
import {normalizeJob,validPairId} from './api.mjs';
import type {KaraokeNotices} from './karaokeNotifications';

type Receipt={track:LiveTrack;at:number;source?:LiveTrack};
type Input={rows:LiveTrack[];saved:string;selected?:LiveTrack;orders:KaraokeNotices;
 getToken:()=>string|null;remember:(tracks:LiveTrack[])=>void;clearError:(id:string)=>void};
const pending=(t:LiveTrack)=>!!t.karaokeUnavailableReason||t.karaokeAvailable===false;
const published=(t:LiveTrack)=>!!t.pairOperationId&&!pending(t)&&t.karaokeAvailable===true;

// Only authenticated observations can override a list snapshot. Never transfer
// approval to a different audio pair or override a new explicit quality block.
function resolve(t:LiveTrack,receipt?:Receipt){
 if(!receipt||receipt.track===t)return t;
 const r=receipt.track;
 if(t.pairOperationId&&r.pairOperationId&&t.pairOperationId!==r.pairOperationId)return t;
 if(t!==receipt.source&&t.karaokeUnavailableReason==='lyrics_quality_blocked')return t;
 if(t!==receipt.source&&published(t)&&t.qualityEditorRevisionId&&t.qualityEditorRevisionId!==r.qualityEditorRevisionId)return t;
 if(t!==receipt.source&&!published(r)&&Date.now()-receipt.at>60000)return t;
 if(!r.pairOperationId&&t.pairOperationId)return t;
 if(published(t)&&r.karaokeUnavailableReason==='lyrics_generation_pending')return t;
 return {...t,readyObserved:true,pairOperationId:r.pairOperationId,karaokeAvailable:r.karaokeAvailable,
  karaokeUnavailableReason:r.karaokeUnavailableReason,qualityEditorRevisionId:r.qualityEditorRevisionId,
  externalLyricsEligible:r.externalLyricsEligible,providerLyricsFormat:r.providerLyricsFormat??t.providerLyricsFormat,
  lyricsFormat:r.lyricsFormat};
}

export function useSongReadiness(input:Input){
 const [receipts,setReceipts]=useState<Map<string,Receipt>>(()=>new Map());
 const latest=useRef(input);latest.current=input;
 const revisions=useRef(new Map<string,Receipt>());
 const observe=useCallback((track:LiveTrack)=>{
  const id=track.providerTrackId;
  if(!isTrackId(id))return;
  const next=new Map(revisions.current);
  next.delete(id);
  next.set(id,{track,at:Date.now(),source:latest.current.rows.find(t=>t.providerTrackId===id)});
  if(next.size>500)next.delete(next.keys().next().value!);
  revisions.current=next;
  setReceipts(next);
  latest.current.remember([track]);
  if(published(track))latest.current.clearError(id);
 },[]);
 const resolveRow=(track:LiveTrack)=>resolve(track,receipts.get(track.providerTrackId));
 const recentPublications=Array.from(receipts.values()).filter(r=>published(r.track)).map(r=>r.track);
 const saved=new Set(input.saved.split(',').filter(isTrackId));
 const rows=new Map<string,LiveTrack>();
 const active=new Set<string>(),legacy=new Set<string>(),unknown=new Set<string>();
 for(const t of input.selected?[input.selected]:input.rows){
  const id=t.providerTrackId;
  if(!isTrackId(id)||t.playbackBlockedReason==='non_music'||t.metadataUnavailable)continue;
  const order=input.orders[id];
  if(!input.selected&&(order?.state==='waiting'||order?.state==='failed'))continue;
  const row=resolveRow(t);
  rows.set(id,row);
  if(pending(row))active.add(id);
  else if(!row.pairOperationId||row.lyricsFormat==='TEXT'){
   if(saved.has(id))legacy.add(id);
   if(!row.pairOperationId&&!input.selected)unknown.add(id);
  }
 }
 const savedIds=useRef(saved);savedIds.current=saved;
 const current=useRef(rows);current.current=rows;
 const signals=useRef<(id:string)=>void>(()=>{});
 const hint=useCallback((id:string)=>signals.current(id),[]);
 const subscriptions=[...new Set([...active,...legacy,...unknown])].slice(0,50);
 const getToken=input.getToken;
 useEffect(()=>{
  let stopped=false,running=false,cursor=0;
  const requests=new Set<string>(),checked=new Map<string,number>();
  const controller=new AbortController();
  const foreground=()=>!stopped&&document.visibilityState!=='hidden'&&navigator.onLine!==false;
  let retryAfter=0;
  async function drain(){
   if(running||!foreground()||!requests.size||Date.now()<retryAfter)return;
   running=true;
   try{
    const token=getToken()??(await api.auth(controller.signal)).accessToken;
    async function worker(){
     while(foreground()&&requests.size&&Date.now()>=retryAfter){
      const id=requests.values().next().value!;
      requests.delete(id);
      const before=current.current.get(id);
      if(!before||published(before)&&before.lyricsFormat!=='TEXT')continue;
      const previous=revisions.current.get(id);
      checked.set(id,Date.now());
      try{
       const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]);
       const raw=await api.status(id,token,signal),job=normalizeJob(raw);
       const t=current.current.get(id);
       if(signal.aborted||stopped||!t||previous!==revisions.current.get(id)||before.pairOperationId!==t.pairOperationId)continue;
       if(published(t)&&!published(before))continue;
       if(job.state!=='ready'||!validPairId(job.pairOperationId))continue;
       if(t.pairOperationId&&job.karaokeAvailable===undefined&&!job.karaokeUnavailableReason&&
        !(t.pairOperationId===job.pairOperationId&&job.lyricsFormat==='LRC'&&!job.lyricsPreparationState&&t.karaokeUnavailableReason!=='lyrics_quality_blocked'))continue;
       const duration=Number(raw.durationSeconds);
       const next={...t,readyObserved:true,pairOperationId:job.pairOperationId,karaokeAvailable:job.karaokeAvailable,
        karaokeUnavailableReason:job.karaokeUnavailableReason,qualityEditorRevisionId:job.qualityEditorRevisionId,
        lyricsFormat:job.lyricsFormat,externalLyricsEligible:job.externalLyricsEligible,
        durationMs:Number.isFinite(duration)&&duration>0?Math.round(duration*1000):t.durationMs};
       if(t.pairOperationId===next.pairOperationId&&t.karaokeAvailable===next.karaokeAvailable&&
        t.karaokeUnavailableReason===next.karaokeUnavailableReason&&t.lyricsFormat===next.lyricsFormat&&
        t.qualityEditorRevisionId===next.qualityEditorRevisionId)continue;
       observe(next);
      }catch(e){
       if(e instanceof Error&&'status' in e){
        if(e.status===429)retryAfter=Date.now()+60000;
        if(e.status===401)api.invalidateAuth();
       }
      }
     }
    }
    await Promise.all([worker(),worker(),worker()]);
   }catch{}finally{running=false;if(requests.size&&foreground()&&Date.now()>=retryAfter)retryAfter=Date.now()+5000}
  }
  signals.current=id=>{if(current.current.has(id)){requests.add(id);void drain()}};
  function scan(force=false){
   if(!foreground())return;
   const now=Date.now();
   for(const id of checked.keys())if(!current.current.has(id))checked.delete(id);
   const ids=[...current.current].filter(([id,t])=>{
    const saved=savedIds.current.has(id);
    if(!saved&&!t.pairOperationId&&!checked.has(id))checked.set(id,now);
    const interval=pending(t)?10000:(!t.pairOperationId||saved&&t.lyricsFormat==='TEXT')?60000:0;
    return interval&&((force&&(pending(t)||saved))||now-(checked.get(id)??0)>=interval);
   }).map(([id])=>id);
   if(ids.length){
    const count=Math.min(ids.length,20);
    for(let i=0;i<count;i++)requests.add(ids[(cursor+i)%ids.length]);
    cursor=(cursor+count)%ids.length;
   }
   void drain();
  }
  const wake=()=>scan(true);
  const initial=window.setTimeout(()=>scan(),500);
  const timer=window.setInterval(()=>scan(),5000);
  window.addEventListener('focus',wake);window.addEventListener('online',wake);
  document.addEventListener('visibilitychange',wake);
  return()=>{stopped=true;controller.abort();clearTimeout(initial);clearInterval(timer);
   window.removeEventListener('focus',wake);window.removeEventListener('online',wake);
   document.removeEventListener('visibilitychange',wake)};
 },[getToken,observe]);
 return {observe,resolveRow,subscriptions,hint,recentPublications};
}
