import {createReviewMedia} from './reviewMedia.mjs';
import {readReviewWithReconnect,reviewFailure,type ReviewConnection} from './lyricsReviewConnection';
import {useEffect,useRef,useState} from 'react';
import {api,type LiveTrack} from './catalog';
import {normalizeTracks} from './api.mjs';
import {fullReviewDetail,fullReviewDecision,matchesFullReviewDecisionReceipt,pendingReviewDetail,matchesPendingReviewReadback,readOnlyWordComparison} from './fullLyricsReview.mjs';
import {FullLyricsReviewPlayer} from './FullLyricsReviewPlayer';
import {reviewDecision,reviewDetail,reviewQueue} from './lyrics-review.mjs';
import {Button} from './interface-templates/default/components/design-system';
import {ReviewTrackRow,LyricsReviewView} from './interface-templates/default/LyricsReviewView';

type PendingRow={candidate?:boolean;id:string;trackId:string;title:string;artist:string};

export function LyricsReview({token,recheck,onKaraokeStart}:{onKaraokeStart:()=>void;token:string;recheck:()=>void}){
 const [loadReviewMedia]=useState(()=>createReviewMedia(api,matchesPendingReviewReadback));
 const [pilot,setPilot]=useState<{token:string;track:LiveTrack;detail:ReturnType<typeof fullReviewDetail>}|null>(null);
 const [showPilot,setShowPilot]=useState(false);
 const [pending,setPending]=useState<PendingRow[]>([]);
 const [pendingReload,setPendingReload]=useState(0);
 const [jobs,setJobs]=useState<{id:string;trackId:string;status:string;failureVersion?:string;failureReason?:string;title?:string;artist?:string}[]>([]);
 const [jobsLoading,setJobsLoading]=useState(true);
 const [jobsError,setJobsError]=useState(false);
 useEffect(()=>{
  const c=new AbortController();
  setJobs([]);setJobsLoading(true);setJobsError(false);
  void (async()=>{
   let cursor:{before:string;beforeId:string}|null=null;
   const seen=new Set<string>();
   do{
    const page=await api.lyricsReviewJobs(cursor?.before,cursor?.beforeId,token,c.signal);
    if(c.signal.aborted)return;
    if(!Array.isArray(page?.items))throw Error('invalid jobs');
    const items=page.items.filter((r:any)=>typeof r?.id==='string'&&typeof r.trackId==='string'&&['processing','awaiting_revision','failed'].includes(r.status));
    setJobs(prev=>[...prev,...items.filter((r:{id:string})=>!prev.some(p=>p.id===r.id))]);
    const next=page.next;
    if(next&&(typeof next.before!=='string'||typeof next.beforeId!=='string'||seen.has(next.beforeId)))throw Error('invalid jobs cursor');
    if(next)seen.add(next.beforeId);
    cursor=next??null;
   }while(cursor&&!c.signal.aborted);
  })().catch(()=>{if(!c.signal.aborted)setJobsError(true)}).finally(()=>{if(!c.signal.aborted)setJobsLoading(false)});
  return()=>c.abort();
 },[token,pendingReload]);
 const [pendingPublishBusy,setPendingPublishBusy]=useState(false);
 const [pendingPublishNotice,setPendingPublishNotice]=useState('');
 const pendingWrite=useRef<AbortController|null>(null);
 const retryRequest=useRef<AbortController|null>(null);
 const [retrying,setRetrying]=useState('');
 useEffect(()=>{setRetrying('');return()=>{retryRequest.current?.abort();retryRequest.current=null}},[token]);
 async function repeatText(id:string,version:string){
  if(retryRequest.current||pendingWrite.current)return;
  const c=new AbortController();
  retryRequest.current=c;setRetrying(id);setPendingPublishNotice('');
  try{
   const result=await api.lyricsReviewRetry(id,version,token,c.signal);
   if(result?.queued!==true)throw Error('retry declined');
   if(!c.signal.aborted)setPendingPublishNotice('Обработка текста поставлена в очередь.');
  }catch{
   if(!c.signal.aborted)setPendingPublishNotice('Не удалось подтвердить запуск. Проверь статус песни в обновлённой очереди.');
  }finally{
   if(retryRequest.current===c){retryRequest.current=null;setRetrying('');setPendingReload(v=>v+1)}
  }
 }
 const [pendingActionError,setPendingActionError]=useState(false);
 const [pendingSelected,setPendingSelected]=useState<PendingRow|null>(null);
 const [pendingDetail,setPendingDetail]=useState<{draft:ReturnType<typeof pendingReviewDetail>;token:string}|null>(null);
 const [pendingDetailError,setPendingDetailError]=useState(false);
 useEffect(()=>{
  setPendingDetail(null);setPendingDetailError(false);setPendingActionError(false);setPendingPublishBusy(false);
  if(!pendingSelected)return;
  const c=new AbortController();
  void api.lyricsQualityReview(pendingSelected.id,token,c.signal).then(raw=>{
   if(!c.signal.aborted)setPendingDetail({draft:pendingReviewDetail(raw,pendingSelected.id,pendingSelected.trackId,pendingSelected.candidate===true),token});
  }).catch(()=>{if(!c.signal.aborted)setPendingDetailError(true)});
  return()=>{c.abort();pendingWrite.current?.abort();pendingWrite.current=null};
 },[pendingSelected,token]);
 const [pendingError,setPendingError]=useState(false);
 const [pendingLoading,setPendingLoading]=useState(true);
 useEffect(()=>{
  const c=new AbortController();
  setPilot(null);setShowPilot(false);
  setPending([]);setPendingError(false);setPendingLoading(true);
  void (async()=>{
   let cursor:{before:string;beforeId:string}|null=null;
   do{
    const page=await api.lyricsReviewPending(cursor?.before,cursor?.beforeId,token,c.signal);
    if(c.signal.aborted)return;
    if(!Array.isArray(page?.items))throw Error('invalid pending queue');
    if(!cursor&&page.comparison){
     try{
      const {detail,title,artist}=readOnlyWordComparison(page.comparison);
      setPilot({token,detail,track:{providerTrackId:detail.trackId,pairOperationId:detail.pairId,title,artist,durationMs:detail.durationMs,lyricsFormat:'LRC'}});
     }catch{/* Invalid comparison must not hide normal reviews. */}
    }
    const items=page.items.filter((r:unknown):r is {id:string;trackId:string;title:string;artist:string}=>!!r&&typeof r==='object'&&'id' in r&&typeof r.id==='string'&&'trackId' in r&&typeof r.trackId==='string'&&'title' in r&&typeof r.title==='string'&&!!r.title.trim()&&'artist' in r&&typeof r.artist==='string');
    setPending(prev=>[...prev,...items.filter((r:{id:string;trackId:string;title:string;artist:string})=>!prev.some(p=>p.id===r.id))]);
    const next=page.next;
    if(next&&(typeof next.before!=='string'||typeof next.beforeId!=='string'||next.beforeId===cursor?.beforeId))throw Error('invalid pending cursor');
    cursor=next??null;
   }while(cursor&&!c.signal.aborted);
  })().catch(()=>{if(!c.signal.aborted)setPendingError(true)}).finally(()=>{if(!c.signal.aborted)setPendingLoading(false)});
  return()=>c.abort();
 },[token,pendingReload]);
 const currentPending=pendingDetail?.token===token&&pendingDetail.draft.id===pendingSelected?.id?pendingDetail.draft:null;
 async function decidePending(kind:'publish'|'rework',reason:string){
  const draft=currentPending,cleaned=reason.trim();
  if(pendingWrite.current||!draft||pendingActionError||(kind==='publish'?!draft.canPublish:(!draft.canRework||!cleaned||cleaned.length>2000)))return;
  const c=new AbortController(),signal=AbortSignal.any([c.signal,AbortSignal.timeout(20000)]);
  pendingWrite.current=c;setPendingPublishBusy(true);setPendingPublishNotice('');
  try{
   const params={generatedResultId:draft.id,reviewVersion:draft.version};
   const receipt=kind==='publish'?await api.lyricsQualityPublishPending(params,token,signal):await api.lyricsQualityDecide({...params,verdict:'needs_rework',reason:cleaned},token,signal);
   if(receipt?.accepted!==true)throw Error('decision unconfirmed');
   const latest=await api.lyricsQualityReview(draft.id,token,signal);
   if(!matchesPendingReviewReadback(latest,draft,kind))throw Error('decision readback unconfirmed');
   if(!c.signal.aborted){setPendingSelected(null);setPendingPublishNotice(kind==='publish'?'Караоке опубликовано.':'Отмечено: требуется доработка.');setPendingReload(v=>v+1)}
  }catch{if(!c.signal.aborted)setPendingActionError(true)}
  finally{if(pendingWrite.current===c){pendingWrite.current=null;setPendingPublishBusy(false)}}
 }
 const [list,setList]=useState<ReturnType<typeof reviewQueue>|null>(null);
 const [selected,setSelected]=useState<string|null>(null);
 const [detail,setDetail]=useState<ReturnType<typeof reviewDetail>|null>(null);
 const [audio,setAudio]=useState('');
 const [full,setFull]=useState<{detail:ReturnType<typeof fullReviewDetail>;track:LiveTrack}|null>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'error'|ReviewConnection>('loading');
 const [busy,setBusy]=useState(false),[retry,setRetry]=useState(0),[filter,setFilter]=useState<'all'|'favorites'>('all');
 const [error,setError]=useState(false),[notice,setNotice]=useState<'publish'|'rework'|null>(null);
 const action=useRef<AbortController|null>(null),more=useRef<AbortController|null>(null);
 useEffect(()=>{
  setStatus('loading');setList(null);setSelected(null);setError(false);
  const c=new AbortController();
  const load=(signal:AbortSignal)=>api.lyricsReviewQueue(filter,null,token,signal);
  const progress=(state:ReviewConnection)=>{if(!c.signal.aborted)setStatus(state)};
  void readReviewWithReconnect(load,c.signal,progress).then(async value=>{
   if(c.signal.aborted)return;
   let queue=reviewQueue(value);
   if(queue.prepareAvailable){
    // User already opened the owner-only review. Admit only the server-pinned
    // pair of private drafts, never trigger generation or publication here.
    const receipt=await api.lyricsReviewPrepare(token,c.signal);
    if(receipt?.prepared!==true||receipt.count!==2)throw Error('draft preparation unconfirmed');
    if(c.signal.aborted)return;
    queue=reviewQueue(await readReviewWithReconnect(load,c.signal,progress));
    if(queue.prepareAvailable)throw Error('draft registration unavailable');
   }
   if(!c.signal.aborted){setList(queue);setStatus('ready')}
  }).catch(e=>{if(!c.signal.aborted)setStatus(reviewFailure(e))});
  return()=>{c.abort();more.current?.abort();more.current=null;action.current?.abort();action.current=null};
 },[token,retry,filter]);
 useEffect(()=>{
  setDetail(null);setFull(null);setAudio('');setError(false);
  if(!selected)return;
  const c=new AbortController();let object='';
  const current=list?.items.find(row=>row.id===selected);
  if(!current)return;
  void api.lyricsReviewDetail(selected,token,c.signal).then(async value=>{
   if(current.phase!=='pilot'){
    const draft=fullReviewDetail(value,selected,current.trackId);
    const raw=await api.catalogTrack(current.trackId,c.signal);
    if(c.signal.aborted)return;
    const track=(normalizeTracks(raw,true) as LiveTrack[]).find(x=>x.providerTrackId===draft.trackId&&x.pairOperationId===draft.pairId&&x.karaokeAvailable!==false&&x.lyricsFormat==='LRC');
    if(!track)throw Error('review media not available');
    setFull({detail:draft,track});return;
   }
   const d=reviewDetail(value,selected);if(c.signal.aborted)return;
   setDetail(d);return api.lyricsReviewAudio(selected,token,c.signal)
  }).then(blob=>{if(!blob||c.signal.aborted)return;object=URL.createObjectURL(blob);setAudio(object)}).catch(()=>{if(!c.signal.aborted)setError(true)});
  return()=>{c.abort();if(object)URL.revokeObjectURL(object);action.current?.abort();action.current=null;setBusy(false)};
 },[selected,token]);
 async function next(){
  if(!list?.next||more.current)return;
  const c=new AbortController();more.current=c;
  try{
   const next=reviewQueue(await api.lyricsReviewQueue(filter,list.next,token,c.signal));
   if(!c.signal.aborted)setList(prev=>{
    if(!prev||prev.next===next.next)return prev;
    const ids=new Set(prev.items.map(x=>x.id));return {next:next.next,items:[...prev.items,...next.items.filter(x=>!ids.has(x.id))]};
   });
  }catch{if(!c.signal.aborted)setError(true)}finally{if(more.current===c)more.current=null}
 }
 async function decide(kind:'publish'|'rework',reason:string){
  if(action.current||(!audio&&full?.detail.id!==selected))return;
  const c=new AbortController();action.current=c;setBusy(true);setError(false);
  try{
   const fullDetail=full?.detail.id===selected?full.detail:null;
   const exact=fullDetail?fullReviewDecision(fullDetail,kind,reason):null;
   const cmd=exact??reviewDecision(detail,kind,reason);
   const v=await api.lyricsReviewDecision(cmd,token,c.signal);
   if(exact?!matchesFullReviewDecisionReceipt(v,exact):v?.accepted!==true)throw Error('unconfirmed decision');
   if(!c.signal.aborted){setNotice(kind);setRetry(v=>v+1)}
  }catch{if(!c.signal.aborted)setError(true)}finally{if(action.current===c){setBusy(false);action.current=null}}
 }
 if(showPilot&&pilot?.token===token)return <FullLyricsReviewPlayer readOnlyComparison key={'readonly:'+pilot.detail.id+':'+pilot.detail.version} onKaraokeStart={()=>{}} track={pilot.track} detail={pilot.detail} token={token} busy={false} error={false} onBack={()=>setShowPilot(false)} onDecision={()=>{}}/>;
 if(full&&full.detail.id===selected)return <FullLyricsReviewPlayer onKaraokeStart={onKaraokeStart} key={full.detail.id+':'+full.detail.version} {...full} token={token} busy={busy} error={error} onBack={()=>setSelected(null)} onDecision={decide}/>;
 if(currentPending){
  const draft=currentPending;
  const track:LiveTrack={providerTrackId:draft.trackId,pairOperationId:draft.pairId,title:draft.title,artist:draft.artist,durationMs:draft.durationMs,lyricsFormat:'LRC'};
  return <FullLyricsReviewPlayer onKaraokeStart={onKaraokeStart} key={draft.id+':'+draft.version} track={track} detail={pendingActionError?{...draft,canPublish:false,canRework:false}:draft} token={token}
   onSelectCandidate={draft.candidate?async()=>{
    if(pendingWrite.current||pendingActionError)return;
    const c=new AbortController();pendingWrite.current=c;setPendingPublishBusy(true);
    try{
     const signal=AbortSignal.any([c.signal,AbortSignal.timeout(30000)]);
     const receipt=await api.lyricsQualitySelect(draft.id,token,signal);
     const latest=await api.lyricsQualityReview(draft.id,token,signal);
     if(receipt?.accepted!==true||!matchesPendingReviewReadback(latest,{...draft,candidate:false,version:draft.version+1},'loaded'))throw Error('selection conflict');
     if(!c.signal.aborted){setPendingSelected(null);setPendingReload(v=>v+1);setPendingPublishNotice('Версия выбрана для проверки. Песня ещё не опубликована.')}
    }catch{if(!c.signal.aborted)setPendingActionError(true)}
    finally{if(pendingWrite.current===c){pendingWrite.current=null;setPendingPublishBusy(false)}}
   }:undefined} busy={pendingPublishBusy} error={pendingActionError} onBack={()=>{if(!pendingWrite.current)setPendingSelected(null)}} onDecision={decidePending} loadStems={(signal,report)=>loadReviewMedia(draft,token,signal,report)}/>;
 }
 return <>{pilot?.token===token&&<section className="ds-profile am-lyrics-review" aria-label="Сравнение таймкодов"><h2>Сравнение таймкодов</h2><ReviewTrackRow trackId={pilot.detail.trackId} title={pilot.track.title} artist={pilot.track.artist} label="По словам · только сравнение" disabled={pendingPublishBusy||!!retrying} open={()=>setShowPilot(true)}/></section>}<section className="ds-profile am-lyrics-review" aria-label="Караоке без исходного текста">
  <h2>Караоке без исходного текста</h2>
  {pendingPublishNotice&&<p role="status">{pendingPublishNotice}</p>}
  <Button variant="secondary" disabled={pendingPublishBusy||!!retrying} onClick={()=>{setPendingSelected(null);setPendingReload(v=>v+1)}}>Обновить очередь</Button>
  {pendingLoading&&<p role="status">Загрузка очереди…</p>}
  {pendingError&&<p role="alert">Не удалось загрузить очередь проверки.</p>}
  {pending.map(row=><ReviewTrackRow key={row.id} {...row} label={row.candidate?'Выбери версию · '+(pending.filter(p=>p.trackId===row.trackId).indexOf(row)+1):'Текст на проверке'} disabled={pendingPublishBusy||!!retrying} open={()=>{setPendingPublishNotice('');setSelected(null);setPendingSelected(row)}}/>)}
 {jobsLoading&&<p role="status">Загрузка заданий обработки…</p>}
 {jobsError&&<p role="alert">Не удалось загрузить задания обработки.</p>}
 {jobs.filter(row=>!pending.some(p=>p.trackId===row.trackId)).map(row=><div key={row.id}><ReviewTrackRow trackId={row.trackId} title={row.title||'Трек '+row.trackId} artist={row.artist} label={row.status==='failed'?'Ошибка обработки':row.status==='awaiting_revision'?'Ожидает регистрации ревизии':'Текст обрабатывается'}/>
  {row.status==='failed'&&typeof row.failureReason==='string'&&row.failureReason&&<p>{row.failureReason}</p>}
  {row.status==='failed'&&row.failureVersion&&<Button variant="secondary" disabled={!!retrying||pendingPublishBusy} onClick={()=>void repeatText(row.id,row.failureVersion!)}>{retrying===row.id?'Запускаем…':'Повторить обработку текста'}</Button>}
 </div>)}
 {pendingSelected&&<div>
  <button type="button" disabled={pendingPublishBusy} onClick={()=>setPendingSelected(null)}>Назад</button>
  {pendingDetailError?<p role="alert">Не удалось открыть ревизию.</p>:<p role="status">Загрузка черновика…</p>}
 </div>}
 </section><LyricsReviewView onKaraokeStart={onKaraokeStart} suppressEmpty={pilot?.token===token||pendingLoading||jobsLoading||pendingError||jobsError||pending.length>0||jobs.length>0} list={list} selected={selected} select={id=>{setNotice(null);setPendingSelected(null);setSelected(id)}} detail={detail?.id===selected?detail:null} audio={detail?.id===selected?audio:''} status={status} error={error} busy={busy} filter={filter} setFilter={v=>{setNotice(null);setFilter(v)}} reload={()=>{if(status==='session'||status==='denied')recheck();else setRetry(v=>v+1)}} next={next} decide={decide} notice={notice}/></>;
}
