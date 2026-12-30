import {useEffect,useState,useMemo} from 'react';
import {api,isTrackId,type LiveTrack} from './catalog';
import {normalizeTracks} from './api.mjs';
import {freshResult,withListResult} from './listLyrics';

type Status=Partial<LiveTrack>;
// Keep only public text outcomes. Never cache account membership or playback grants.
const recent=new Map<string,Status>();
function cached(id:string){
 const status=recent.get(id);
 return status&&freshResult(status.playlistResult)?status:undefined;
}
type Page={key:string;items:Map<string,Status>};

// The saved list belongs to the account. This public read only asks for
// per-recording status and never changes membership or the stored order.
export function useFavoriteStatuses(key:string){
 const [page,setPage]=useState<Page>({key:'',items:new Map()});
 useEffect(()=>{
  if(!key){setPage(old=>old.key?{key:'',items:new Map()}:old);return}
  const controller=new AbortController();
  const ids=[...new Set(key.split(',').filter(isTrackId))];
  const items=new Map<string,Status>();
  const pending=ids.filter(id=>{
   const prior=cached(id);
   if(prior)items.set(id,prior);
   return !prior;
  });
  if(items.size)setPage({key,items:new Map(items)});
  void (async()=>{
   let limited=false;
   for(let i=0;i<pending.length&&!controller.signal.aborted;i+=20){
    const batch=pending.slice(i,i+20);
    const rows=new Map<string,LiveTrack>();
    try{
     if(!limited){
      const data=await api.savedStatuses(batch,AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]));
      for(const row of normalizeTracks(data,false,true) as LiveTrack[]){
       if(batch.includes(row.providerTrackId))rows.set(row.providerTrackId,withListResult(row,data.items));
      }
     }
    }catch(error){limited=!!error&&typeof error==='object'&&'status' in error&&error.status===429}
    if(controller.signal.aborted)return;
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
    setPage({key,items:new Map(items)});
   }
  })();
  return()=>controller.abort();
 },[key]);
 const current=page.key===key?page.items:undefined;
 return useMemo(()=>{
 function resolve(t:LiveTrack){
  const status=current?.get(t.providerTrackId)??cached(t.providerTrackId);
  if(!status||t.playbackBlockedReason==='non_music'||(t.pairOperationId&&!status.pairOperationId))return t;
  if(status.playlistResult&&(!freshResult(status.playlistResult)||t.providerLyricsFormat==='TEXT'||t.providerLyricsFormat==='LRC'))return t;
  return {...t,...status};
 }
 return {resolve,pending:(id:string)=>!!key&&!current?.has(id)&&!cached(id)};
 },[key,current]);
}
