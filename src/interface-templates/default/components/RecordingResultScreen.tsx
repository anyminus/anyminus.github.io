import {StarsSupport} from '../../../StarsSupport';
import {keepUiWords} from '../../../titleTypography.mjs';
import {useEffect,useLayoutEffect,useRef,useState,type Ref} from 'react';
import {storyWaitingMessage} from '../../../recordingStory.mjs';
import {CirclePlus,Download,Share2,Settings,X} from 'lucide-react';
import {AppBrandIcon,Button,IconButton,NativeDialog} from './design-system';
import {t as trUi} from '../../../i18n.mjs';
function StoryWaitingLine({stage}:{stage:'prepare'|'compress'|'upload'|'almost'|'editor'}){
 const [elapsed,setElapsed]=useState(0);
 useEffect(()=>{const start=Date.now();const timer=window.setInterval(()=>{const next=Date.now()-start;setElapsed(next);if(stage==='editor'&&next>=24000)window.clearInterval(timer)},4000);return()=>window.clearInterval(timer)},[stage]);
 const message=storyWaitingMessage(stage,elapsed);
 const settled=stage==='editor'&&elapsed>=24000;
 return <div className="recording-story-waiting-line" aria-hidden={settled?undefined:true} role={settled?'status':undefined} data-settled={settled}><span key={message}>{keepUiWords(trUi(message))}</span></div>;
}
type TransferProps={story?:boolean;download?:boolean;hint:string;storyProgress?:number|null;storyStage?:string;onCancel?:()=>void};
export function RecordingTransferDialog({story=false,download=false,hint,storyProgress,storyStage,onCancel}:TransferProps){
 const dialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{const element=dialog.current;if(!element)return;element.showModal();return()=>{if(element.open)element.close()}},[]);
 const waitingStage=storyStage===trUi('Сжимаем видео…')?'compress':storyStage===trUi('Загружаем видео…')?(storyProgress!=null&&storyProgress>=90?'almost':'upload'):'prepare';
 const label=trUi(story?'Готовим видео для Stories…':download?'Загружаем видео…':'Готовим видео для отправки…');
 const message=story?trUi(waitingStage==='compress'?'Готовим твоё выступление…':waitingStage==='upload'||waitingStage==='almost'?'Отправляем видео в Telegram…':'Готовим видео для Stories…'):(hint||label);
 // The existing upload/compression callbacks append the real percent to the translated status.
 const percent=hint.match(/ (\d{1,3})%$/);
 const value=story?storyProgress??undefined:percent?Math.min(100,Number(percent[1])):undefined;
 return <NativeDialog dialogRef={dialog} className="recording-transfer-dialog" data-am-edge-block label={label} onDismiss={()=>{}}>
  <div className="recording-transfer-content">
   <div className="recording-transfer-status" role="status"><strong>{keepUiWords(message)}</strong>{story&&value!=null&&<span>{value}%</span>}</div>
   <progress aria-label={storyStage||label} max={100} value={value}/>
   {story&&<StoryWaitingLine key={waitingStage} stage={waitingStage}/>}
   <Button variant="secondary" autoFocus onClick={onCancel}>{keepUiWords(trUi('Отменить передачу'))}</Button>
  </div>
 </NativeDialog>;
}
type Props={supportTrackId?:string;supportToken?:string|null;url:string;filename:string;mini:boolean;admin:boolean;busy:boolean;videoShareBusy?:boolean;downloadBusy?:boolean;onCancelVideoShare?:()=>void;storyBusy:boolean;storyProgress?:number|null;storyStage?:string;storyHint?:string;storyPremiumBlocked?:boolean;onDismissStoryHint?:()=>void;onCancelStory?:()=>void;hint:string;warning?:string;videoRef?:Ref<HTMLVideoElement>;onClose:()=>void;onAdmin:()=>void;onSave:()=>void;onSaveRequest?:()=>void;onShare:()=>void;onStory:()=>void};
export function RecordingResultScreen({supportTrackId,supportToken,url,filename,mini,admin,busy,videoShareBusy=false,downloadBusy=false,onCancelVideoShare,storyBusy,storyProgress,storyStage,storyHint,storyPremiumBlocked=false,onDismissStoryHint,onCancelStory,hint,warning,videoRef,onClose,onAdmin,onSave,onSaveRequest,onShare,onStory}:Props){
 const editorWaiting=!storyBusy&&storyHint===trUi('Запрошено открытие редактора истории. Публикация не подтверждена.');
 const transferring=storyBusy||videoShareBusy||downloadBusy;
 const blocked=busy||transferring;
 const premiumHint=storyHint===trUi('Функция доступна подписчикам Telegram Premium');
 const [premiumBefore,premiumAfter]=keepUiWords(trUi('Функция доступна подписчикам Telegram Premium')).split('Telegram Premium');
 return <section className="recording-result-screen" data-transfer-active={transferring||undefined} aria-label={trUi('Видео готово!')}>
  <header className="recording-result-heading"><IconButton label={trUi('Закрыть')} disabled={blocked} onClick={onClose}><X size={24} aria-hidden="true"/></IconButton><h1>{keepUiWords(trUi('Видео готово!'))}</h1><div className="recording-star-actions">{mini&&supportToken&&<StarsSupport compact source="video" trackId={supportTrackId} key={supportToken} token={supportToken} disabled={blocked}/>}{admin&&<IconButton label={trUi('Технические параметры записи')} disabled={blocked} onClick={onAdmin}><Settings size={23} aria-hidden="true"/></IconButton>}</div></header>
  <div className="recording-result-preview"><video onLoadedMetadata={({currentTarget:v})=>{v.dataset.wide=String(v.videoWidth>v.videoHeight)}} ref={videoRef} src={url} controls playsInline preload="metadata" disablePictureInPicture aria-label={trUi('Записанное видео')}/></div>
  <div className="recording-result-footer"><div className="recording-story-action">{premiumHint&&storyPremiumBlocked&&<div className="help-bubble recording-story-premium-bubble" data-side="top"><div className="help-bubble-tail" aria-hidden="true"/><div className="help-bubble-body"><span role="status" id="recording-story-premium-hint">{premiumBefore}<a className="recording-story-premium-link" href="tg://premium_offer">Telegram Premium</a>{premiumAfter}</span><IconButton label={trUi('Закрыть подсказку')} onClick={onDismissStoryHint}><X size={18} aria-hidden="true"/></IconButton></div></div>}<Button variant="primary" busy={storyBusy} disabled={blocked} aria-disabled={storyPremiumBlocked||undefined} aria-describedby={premiumHint&&storyPremiumBlocked?'recording-story-premium-hint':undefined} onClick={onStory}><CirclePlus size={22} aria-hidden="true"/>{keepUiWords(trUi(storyBusy?'Готовим видео для Stories…':'Опубликовать в Stories'))}</Button></div>
   {editorWaiting&&<div className="recording-story-editor-wait"><p className="recording-result-status" role="status">{keepUiWords(trUi('Открываем Stories в Telegram…'))}</p><StoryWaitingLine stage="editor"/></div>}
   {storyHint&&!premiumHint&&!editorWaiting&&<p className="recording-result-status" role="status">{keepUiWords(storyHint)}</p>}
   <div className="recording-result-secondary">{mini?<Button variant="secondary" disabled={blocked} onClick={onSave}><Download size={19} aria-hidden="true"/>{keepUiWords(trUi('Сохранить видео'))}</Button>:<a className="recording-result-save" href={url} download={filename} aria-disabled={blocked} onClick={event=>{if(blocked)event.preventDefault();else onSaveRequest?.()}}><Download size={19} aria-hidden="true"/>{keepUiWords(trUi('Сохранить видео'))}</a>}<Button variant="secondary" disabled={blocked} onClick={onShare}><Share2 size={19} aria-hidden="true"/>{trUi(videoShareBusy?'Готовим видео для отправки…':busy&&!storyBusy&&!downloadBusy?'Открыто меню отправки…':'Поделиться')}</Button></div>
   {hint&&!transferring&&<p className="recording-result-status" role="status">{keepUiWords(hint)}</p>}{warning&&<p className="recording-result-status" role="status">{keepUiWords(warning)}</p>}
   <div className="recording-result-brand"><AppBrandIcon size={22}/><span>AnyMinus Karaoke</span></div>
  </div>
  {transferring&&<RecordingTransferDialog story={storyBusy} download={downloadBusy} hint={hint} storyProgress={storyProgress} storyStage={storyStage} onCancel={storyBusy?onCancelStory:onCancelVideoShare}/>}
 </section>;
}

export function RecordingProblem({message,dismiss,alternate,retry}:{message:string;dismiss:()=>void;alternate?:()=>void;retry?:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{const el=dialog.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close()}},[]);
 return <NativeDialog dialogRef={dialog} className="recording-transfer-dialog" data-am-edge-block label={message} onDismiss={dismiss}>
  <div className="recording-transfer-content" style={{maxHeight:'75dvh',overflowY:'auto'}}>
   <div role="alert" className="recording-transfer-status"><strong>{keepUiWords(message)}</strong></div>
   {alternate&&<Button variant="primary" onClick={alternate}>{trUi('Поделиться через телефон')}</Button>}
   {retry&&<Button variant="secondary" onClick={retry}>{trUi('Повторить')}</Button>}
   <Button variant="secondary" autoFocus onClick={dismiss}>{trUi('Закрыть')}</Button>
  </div>
 </NativeDialog>
}
