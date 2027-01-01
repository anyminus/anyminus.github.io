import {useState,type ReactNode} from 'react';
import {ArrowUpRight,Mic,MoreHorizontal,Search} from 'lucide-react';
import {BottomSheet} from '../default/components/design-system';
import {t} from '../../i18n.mjs';

export function CoverStory({editorial,artwork,title,artist,open,search,tools}:{
 editorial:boolean;artwork:ReactNode;title:string;artist:string;open:()=>void;search:()=>void;tools:ReactNode
}){
 return <section className={editorial?'poster':'panorama'}>
  <header className="story-bar"><strong>AnyMinus</strong>
   <button type="button" onClick={search} aria-label={t('Найти песню')}><Search/></button>{tools}
  </header>
  <button type="button" className="story-open art-feature" onClick={open}>
   <span className="story-image">{artwork}</span>
   <span className="story-caption"><strong>{title}</strong><span>{artist}</span>
    <b>{editorial?<>{t('Караоке')} <ArrowUpRight/></>:<><Mic size={18}/>{t('Караоке')}</>}</b>
   </span>
  </button>
 </section>;
}

export function SongStrip({cover,info,actions,editorial}:{cover:ReactNode;info:ReactNode;actions:ReactNode;editorial:boolean}){
 const [open,setOpen]=useState(false);
 return <article className={editorial?'art-track print-track':'art-track sea-track'}>
  {cover}<div className="track-info">{info}</div>
  <button type="button" className="art-more" aria-label={t('Песня')} onClick={()=>setOpen(true)}><MoreHorizontal/></button>
  {open&&<BottomSheet label={t('Песня')} onClose={()=>setOpen(false)}>
   <div className="art-options" onClick={()=>setOpen(false)}>{actions}</div>
   <button className="secondary" onClick={()=>setOpen(false)}>{t('Закрыть')}</button>
  </BottomSheet>}
 </article>
}

export function RecordSleeve({cover,title,editorial}:{cover:ReactNode;title:ReactNode;editorial:boolean}){
 return editorial?<div className="print-sleeve">{cover}{title}</div>:
  <div className="sea-sleeve"><div className="sea-photo">{cover}</div>{title}</div>;
}

export function IndexBar({items,editorial}:{items:{label:string;active:boolean;icon:ReactNode;select:()=>void}[];editorial:boolean}){
 return <nav className={'tab-bar art-nav '+(editorial?'index-nav':'coast-nav')} aria-label={t('Навигация')}>
  {items.map(({label,active,icon,select})=><button type="button" key={label} aria-current={active?'page':undefined} onClick={select}>
   {!editorial&&icon}<span>{label}</span>
  </button>)}
 </nav>
}
