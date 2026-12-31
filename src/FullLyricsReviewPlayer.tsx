import {useState} from 'react';
import {type LiveTrack} from './catalog';
import {LiveCatalog} from './LiveCatalog';
import {type fullReviewDetail} from './fullLyricsReview.mjs';
import {LyricsReviewActions} from './interface-templates/default/components/LyricsReviewActions';

const noop=()=>{};
const emptyLaunch=()=>null;
export type PrivateReviewStemLoader=(signal:AbortSignal,report:(message:string)=>void)=>Promise<ArrayBuffer[]>;
type Props={readOnlyComparison?:boolean;onKaraokeStart:()=>void;onSelectCandidate?:()=>void;loadStems?:PrivateReviewStemLoader;track:LiveTrack;detail:ReturnType<typeof fullReviewDetail>;token:string;onBack:()=>void;busy:boolean;error:boolean;onDecision:(action:'publish'|'rework',reason:string)=>void};

export function FullLyricsReviewPlayer({readOnlyComparison=false,onKaraokeStart,track,detail,token,onBack,busy,error,onDecision,onSelectCandidate,loadStems}:Props){
 const [heard,setHeard]=useState(false);
 const lyrics=(rows:typeof detail.draft)=>rows.map(row=>({...row,endMs:null}));
 return <LiveCatalog onKaraokeStart={onKaraokeStart} creationEnabled={false} telegramAuthorized telegramBusy={false} telegramError="" getTelegramToken={()=>token} onTelegramLogin={noop} onTelegramLogout={noop} lyricsSubscribed={false} onToggleLyricsSubscription={noop} onOpenLyricsRequests={noop} onLyricsAvailable={noop} onBack={onBack} track={track} takeLaunch={emptyLaunch} onReady={noop} liked={false} onLike={noop} onShare={noop} onArtist={noop} onSearch={noop} onPlayed={noop} font={32} autoScroll rememberSongPlayback={false} privateReview={{
  loadStems,trackId:detail.trackId,pairId:detail.pairId,durationMs:detail.durationMs,draft:lyrics(detail.draft),existing:lyrics(detail.existing),onHeard:()=>setHeard(true),toolbar:readOnlyComparison?<p className="metadata">Только сравнение · без публикации</p>:onSelectCandidate?<div><button type="button" disabled={!heard||busy||error} onClick={onSelectCandidate}>Выбрать эту версию для проверки</button>{error&&<p role="alert">Не удалось подтвердить выбор. Обнови очередь.</p>}</div>:<LyricsReviewActions canPublish={detail.canPublish} canRework={detail.canRework} heard={heard} busy={busy} error={error} onDecision={(action,reason)=>{if(action!=='publish'||heard)onDecision(action,reason)}}/>
 }}/>;
}
