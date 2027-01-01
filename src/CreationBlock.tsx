import {useEffect} from 'react';
import {t} from './i18n.mjs';
import {noteCreationBlock} from './routeDiagnostics';

const labels:Record<string,string>={
 source_unavailable:'Недоступно у источника',
 duration_missing:'Длительность неизвестна',
 duration_invalid:'Некорректная длительность',
 duration_limit:'Допустимо от 1 с до 15 мин',
 non_music:'Не музыкальная запись',
 invalid_track_id:'Неверный ID трека',
 unverified_media:'Нет подтверждения аудио'
};
const recent=new Map<string,number>();
export function CreationBlock({id,reason,durationMs,surface}:{id:string;reason:string;durationMs?:number|null;surface:'song'|'row'}){
 useEffect(()=>{
  const trackId=/^\d{1,20}$/.test(id)?id:null;
  const entry={trackId,reason,surface,durationMs:Number.isFinite(durationMs)?durationMs??null:null};
  const key=JSON.stringify(entry),now=Date.now();
  if(now-(recent.get(key)??0)<60000)return;
  recent.delete(key);
  if(recent.size>=200)recent.delete(recent.keys().next().value!);
  recent.set(key,now);
  console.warn('karaoke_creation_blocked',entry);
  noteCreationBlock(entry);
 },[id,reason,durationMs,surface]);
 if(surface==='song'&&reason==='non_music')return <>{t('Это не музыкальная запись. Воспроизведение недоступно.') }</>;
 return <>{t(labels[reason]??labels.unverified_media)}</>;
}
