import {createPortal} from 'react-dom';
import {useState,type ReactNode} from 'react';
import {SlidersHorizontal} from 'lucide-react';
import {enqueueJourney} from '../../analytics';
import {MicVocal,Music2} from 'lucide-react';
import type {Mixer} from '../default/components/components';
import {BottomSheet,Slider} from '../default/components/design-system';
import {t} from '../../i18n.mjs';

export function Stage({trackId,cover,video,play,mix,trigger,seek,disabled,coach}:{
 trackId:string;cover:string|null;video:boolean;play:ReactNode;mix:ReactNode;trigger:ReactNode;seek:(offset:number)=>void;disabled:boolean;coach:boolean
}){
 const [host,setHost]=useState<Element|null>(null);
 const open=!!host;
 const label=t('Микшер');
 return <>
  <div className={video?'stage-transport karaoke-transport camera-transport':'stage-transport'}>
   <button type="button" disabled={disabled} aria-label={t('Назад 10 секунд')} onClick={()=>seek(-10)}>−10</button>
   {play}
   <button type="button" disabled={disabled} aria-label={t('Вперёд 10 секунд')} onClick={()=>seek(10)}>+10</button>
  </div>
  <div className={video?"stage-actions camera-tools":"stage-actions"}>
   <button type="button" aria-label={label} aria-expanded={open} onClick={e=>{enqueueJourney('mixer_open',trackId);setHost(e.currentTarget.closest(".karaoke-screen"))}}><SlidersHorizontal size={19}/>{label}</button>
   {trigger}
  </div>
  {coach&&!open&&mix}
  {host&&createPortal(<BottomSheet label={label} onClose={()=>setHost(null)} dismissLabel={t('Закрыть')}>
   <div className="stage-mixer">
    <h2>{label}</h2>
    {cover&&<img alt="" className="mix-cover" src={cover} referrerPolicy="no-referrer"/>}
    {mix}
    <button className="primary" type="button" onClick={()=>setHost(null)}>{t('Готово')}</button>
   </div>
  </BottomSheet>,host)}
 </>;
}

export function Tide({fraction}:{fraction:number}){
 const y=(x:number)=>14-6*Math.sin(x*4*Math.PI);
 const at=Math.max(0,Math.min(1,fraction||0));
 return <svg className="tide" viewBox="0 0 320 28" preserveAspectRatio="none" aria-hidden="true">
  <polyline fill="none" stroke="currentColor" strokeWidth="1.7" points={wave}/>
  <circle cx={6+308*at} cy={y(at)} r="5" fill="#ef754e" stroke="white"/>
 </svg>;
}
const wave=Array.from({length:101},(_,i)=>(6+3.08*i)+','+(14-6*Math.sin(i*Math.PI/25))).join(' ');

export function ConsoleMixer({music,vocals,musicMuted,vocalsMuted,onMusic,onVocals,onToggleMusic,onToggleVocals}:Parameters<typeof Mixer>[0]){
 const channels=[
  {label:t('Музыка'),level:music,muted:musicMuted,set:onMusic,toggle:onToggleMusic,Icon:Music2},
  {label:t('Голос артиста'),level:vocals,muted:vocalsMuted,set:onVocals,toggle:onToggleVocals,Icon:MicVocal}
 ];
 return <section className="console-levels" aria-label={t('Микшер')}>
  {channels.map(({label,level,muted,set,toggle,Icon})=><div key={label} className="console-channel">
   <button type="button" onClick={toggle} aria-pressed={muted} aria-label={t('Приглушить: ')+label}>
    <Icon size={18}/>{label}
   </button>
   <output>{muted?0:level}%</output>
   <Slider min="0" max="100" value={muted?0:level} aria-label={label} disabled={muted} onChange={e=>set(+e.currentTarget.value)}/>
  </div>)}
 </section>
}
