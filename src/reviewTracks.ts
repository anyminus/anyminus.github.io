import {createContext,useContext,useEffect,useState} from 'react';
import {api} from './catalog';

const empty=new Set<string>();
export const ReviewTracks=createContext<ReadonlySet<string>>(empty);
export function useInReview(id:string){return useContext(ReviewTracks).has(id)}
export function useReviewTracks(token:string|null,inReview:boolean){
 const [snapshot,setSnapshot]=useState<{token:string;ids:Set<string>}|null>(null);
 useEffect(()=>{
  if(!token||inReview){setSnapshot(null);return}
  const controller=new AbortController();
  const {signal}=controller;
  void (async()=>{
   const ids=new Set<string>(),seen=new Set<string>();
   let cursor:{before:string;beforeId:string}|null=null;
   do{
    const page=await api.lyricsReviewPending(cursor?.before,cursor?.beforeId,token,signal);
    if(signal.aborted||!Array.isArray(page?.items))return;
    for(const item of page.items)if(typeof item?.trackId==='string')ids.add(item.trackId);
    cursor=page.next??null;
    if(cursor){
     if(!cursor.before||!cursor.beforeId||seen.has(cursor.beforeId))return;
     seen.add(cursor.beforeId);
    }
   }while(cursor);
   if(!signal.aborted)setSnapshot({token,ids});
  })().catch(()=>{if(!signal.aborted)setSnapshot(null)});
  return()=>controller.abort();
 },[token,inReview]);
 return snapshot&&snapshot.token===token?snapshot.ids:empty;
}
