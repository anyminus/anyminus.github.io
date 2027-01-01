import {useEffect,useState,useMemo} from 'react';
import {api,isTrackId,type LiveTrack} from './catalog';
import {normalizeTracks} from './api.mjs';
import {freshResult,withListResult} from './listLyrics';
import {readFavoriteStatusBatches} from './favoriteStatusBatches.mjs';

type Status=Partial<LiveTrack>;
// Keep only public text outcomes. Never cache account membership or playback grants.
const recent=new Map<string,Status>();
function cached(id:string){
 const status=recent.get(id);
 return status&&freshResult(status.playlistResult)?status:undefined;
}
type Page={key:string;items:Map<string,Status>;unavailable:boolean;retryAt:number};
const blank=():Page=>({key:'',items:new Map(),unavailable:false,retryAt:0});

// The saved list belongs to the account. This public read only asks for
// per-recording status and never changes membership or the stored order.
export function useFavoriteStatuses(key:string,scope:string){
 const identity=JSON.stringify([scope,key]);
 const [page,setPage]=useState<Page>(blank);
 const [attempt,setAttempt]=useState(0);
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{
  if(!key){setPage(old=>old.key?blank():old);return}
  const controller=new AbortController();
  const ids=[...new Set(key.split(',').filter(isTrackId))];
  // Reuse completed batches on explicit retry, never across account/list changes.
  const items=page.key===identity?new Map(page.items):new Map<string,Status>();
  const pending=ids.filter(id=>{
   const prior=items.get(id)??cached(id);
   if(prior)items.set(id,prior);
   return !prior;
  });
  setPage({key:identity,items:new Map(items),unavailable:false,retryAt:0});
  void (async()=>{
   const result=await readFavoriteStatusBatches(pending,controller.signal,
    (batch,signal)=>api.savedStatuses(batch,AbortSignal.any([signal,AbortSignal.timeout(15000)])),
    (batch,data)=>{
     const rows=new Map<string,LiveTrack>();
     for(const row of normalizeTracks(data,false,true) as LiveTrack[]){
      if(batch.includes(row.providerTrackId))rows.set(row.providerTrackId,withListResult(row,data.items));
     }
     for(const id of batch){
      const t=rows.get(id);
      const status:Status=t?.pairOperationId?{pairOperationId:t.pairOperationId,karaokeAvailable:t.karaokeAvailable,karaokeUnavailableReason:t.karaokeUnavailableReason,qualityEditorRevisionId:t.qualityEditorRevisionId,lyricsFormat:t.lyricsFormat,readyObserved:true}:t?.providerLyricsFormat?{providerLyricsFormat:t.providerLyricsFormat,playlistResult:t.playlistResult,externalLyricsTextFound:t.externalLyricsTextFound,externalLyricsEligible:t.externalLyricsEligible}:{};
      if(status.playlistResult){
       recent.delete(id);
       if(recent.size>=500)recent.delete(recent.keys().next().value!);
       recent.set(id,status);
      }
      items.set(id,status);
     }
     setPage({key:identity,items:new Map(items),unavailable:false,retryAt:0});
    });
   if(!controller.signal.aborted&&!result.complete){setNow(Date.now());setPage({key:identity,items:new Map(items),unavailable:true,retryAt:result.retryAt})}
  })();
  return()=>controller.abort();
 },[key,identity,attempt]);
 const current=page.key===identity?page.items:undefined;
 const unavailable=!!current&&page.unavailable;
 const retryAt=unavailable?page.retryAt:0;
 useEffect(()=>{
  if(!retryAt)return;
  let timer:number|undefined;
  function update(){
   const remaining=retryAt-Date.now();
   if(remaining<=0){setNow(Date.now());return}
   timer=window.setTimeout(update,Math.min(2147483647,remaining+1));
  }
  update();return()=>clearTimeout(timer);
 },[retryAt]);
 const retryEnabled=unavailable&&(!retryAt||retryAt<=now);
 return useMemo(()=>{
 function resolve(t:LiveTrack){
  const status=current?.get(t.providerTrackId)??cached(t.providerTrackId);
  if(!status||t.playbackBlockedReason==='non_music'||(t.pairOperationId&&!status.pairOperationId))return t;
  if(status.playlistResult&&(!freshResult(status.playlistResult)||t.providerLyricsFormat==='TEXT'||t.providerLyricsFormat==='LRC'))return t;
  return {...t,...status};
 }
 return {resolve,pending:(id:string)=>!!key&&!current?.has(id)&&!cached(id),unavailable,retryEnabled,retry:()=>{if(retryEnabled)setAttempt(v=>v+1)}};
 },[key,current,unavailable,retryEnabled]);
}
