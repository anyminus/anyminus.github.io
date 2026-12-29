// A single compressed pair per mounted, authenticated review queue.
export function createReviewMedia(api, matches) {
 let cache;
 return async (draft, token, signal, report) => {
  const key=JSON.stringify([draft.id,draft.version,draft.pairId,draft.vocalsSha,draft.resultSha]);
  const stop=new AbortController();
  const timeout=AbortSignal.any([signal,stop.signal,AbortSignal.timeout(90000)]);
  const started=performance.now();
  let stage='download';
  const log=(event,status=0)=>console.info('review-media',{stage,event,status,ms:Math.round(performance.now()-started)});
  try {
   let blobs=cache?.key===key&&cache.token===token?cache.blobs:null;
   if(!blobs){
    cache=undefined;
    const fractions=[0,0];
    const progress=i=>(bytes,total)=>{
     if(timeout.aborted||!total)return;
     fractions[i]=bytes/total;
     report('Загрузка аудио · '+Math.floor(50*(fractions[0]+fractions[1]))+'%');
    };
    blobs=await Promise.all([
     api.lyricsQualityReviewInstrumental(draft.id,token,timeout,progress(0)),
     api.lyricsQualityReviewAudio(draft.id,token,timeout,progress(1))
    ]);
    log('complete');
   }else log('cached');
   stage='revision';
   report('Проверяем версию');
   const latest=await api.lyricsQualityReview(draft.id,token,timeout);
   if(!matches(latest,draft,'loaded'))throw Error('revision changed while loading');
   timeout.throwIfAborted();
   log('complete');
   stage='buffers';
   const buffers=await Promise.all(blobs.map(blob=>blob.arrayBuffer()));
   timeout.throwIfAborted();
   cache={key,token,blobs};
   log('complete');
   report('Подготовка звука');
   return buffers;
  }catch(error){
   if(!signal.aborted){cache=undefined;log(timeout.aborted?'timeout':'failed',Number(error?.status)||0)}
   throw error;
  }finally{stop.abort()}
 };
}
