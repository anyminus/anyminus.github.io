import {reviewDetail,reviewDecision} from './lyrics-review.mjs';

const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const TRACK=/^\d{1,20}$/u;
const SHA=/^[a-f0-9]{64}$/u;

/**
 * Full listening admission is separate from permission to publish.
 * Only call this with a response to the authenticated owner detail route.
 * The server owns the proof and revalidates it on every decision.
 */
export function fullReviewDetail(value,id,trackId){
 if(typeof id!=='string'||!UUID.test(id)||typeof trackId!=='string'||!TRACK.test(trackId)||
    value?.kind!=='full'||value.ownerReviewRequired!==true||value.trackId!==trackId||typeof value.pairId!=='string'||!UUID.test(value.pairId)||
    !SHA.test(value.resultSha??'')||!SHA.test(value.vocalsSha??'')||!SHA.test(value.sourceSha??''))throw Error('invalid full review identity');
 return {...reviewDetail(value,id), trackId, pairId:value.pairId, resultSha:value.resultSha,
   sourceSha:value.sourceSha, vocalsSha:value.vocalsSha};
}

export function matchFullReviewAudio(detail,{trackId,pairId,durationMs}){
 if(detail.trackId!==trackId||detail.pairId!==pairId||!Number.isSafeInteger(durationMs)||
    Math.abs(detail.durationMs-durationMs)>250||detail.draft.at(-1)?.startMs>=durationMs)throw Error('review media changed');
 return true;
}

export function matchesFullReviewDecisionReceipt(value,choice){
 return value?.accepted===true&&value.id===choice.id&&value.pairId===choice.pairId&&
  value.resultSha===choice.resultSha&&value.version===choice.version+1&&value.action===choice.action;
}

export function fullReviewDecision(detail,action,reason){
 const choice=reviewDecision(detail,action,reason);
 if(!UUID.test(detail.id)||!UUID.test(detail.pairId)||!SHA.test(detail.resultSha))throw Error('invalid revision lock');
 return {...choice,pairId:detail.pairId,resultSha:detail.resultSha,...(action==='publish'?{confirmFullRevision:true}:{})};
}


// Authenticated queue rows pin the track identity. Only the matching private
// quality endpoint may supply this draft and its permission to publish.
export function pendingReviewDetail(value,id,trackId,candidate=false){
 const q=value?.revision;
 if(!q||q.id!==id||q.trackId!==trackId||q.active!==!candidate||(candidate&&(q.textOrigin!=='external'||q.publishedBefore!==false))||q.state!=='unreviewed'||q.parentRevision!==null||q.sdkFormat!=='NONE'||
    value?.lyrics?.format!=='LRC'||typeof value.lrc!=='string'||!value.lrc.trim()||typeof value.title!=='string'||!value.title.trim()||typeof value.artist!=='string')throw Error('invalid pending revision');
 return {...fullReviewDetail({...q,kind:'full',ownerReviewRequired:true,draft:value.lyrics.lines,existing:[],canPublish:!candidate&&value.canPublishPending===true,canRework:!candidate},id,trackId),candidate,title:value.title,artist:value.artist};
}

export function matchesPendingReviewReadback(value,detail,action){
 const q=value?.revision;
 return !!q&&q.id===detail.id&&q.trackId===detail.trackId&&q.pairId===detail.pairId&&q.resultSha===detail.resultSha&&
   q.sourceSha===detail.sourceSha&&q.vocalsSha===detail.vocalsSha&&q.durationMs===detail.durationMs&&
   q.version===detail.version+(action==='loaded'?0:1)&&
   (action==='publish'?q.publishedBefore===true:action==='rework'?q.state==='needs_rework':q.active===!detail.candidate&&q.state==='unreviewed');
}

// A comparison is an authenticated read-only response from the owner's pending
// review endpoint, not an ordinary publishable queue row. Preserve exact text.
export function readOnlyWordComparison(value){
 if(value?.canPublish!==false||value?.canRework!==false||typeof value.title!=='string'||!value.title.trim()||value.title.length>400||
    typeof value.artist!=='string'||value.artist.length>400)throw Error('invalid read-only comparison');
 const detail=fullReviewDetail(value,value.id,value.trackId);
 if(detail.existing.length!==detail.draft.length||!detail.draft.some(l=>Array.isArray(l.words)&&l.words.length>0)||
    !detail.draft.every((l,i)=>l.text===detail.existing[i].text))throw Error('comparison text mismatch');
 return {detail,title:value.title,artist:value.artist};
}
