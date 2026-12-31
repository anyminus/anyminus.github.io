import type {ReactNode} from 'react';
import {Heart,Share2} from 'lucide-react';
import {t as trUi} from '../../../i18n.mjs';
import {CollectionCardCover} from '../../../PublishedPlaylists';
import {CatalogProfileHero} from './components';
import {IconButton} from './design-system';

type CollectionDetailViewProps={
 header:(actions:ReactNode)=>ReactNode;
 id:string;
 title:string;
 coverUrl?:string|null;
 summary:ReactNode;
 favorite:boolean;
 actionsDisabled?:boolean;
 onFavorite?:()=>void;
 onShare?:()=>void;
 feedback?:ReactNode;
 administration?:ReactNode;
 children:ReactNode;
};

// One collection page for public and provider data. Route-specific controllers
// own loading, permissions, favorites and sharing; only their content varies.
export function CollectionDetailView({header,id,title,coverUrl,summary,favorite,actionsDisabled,onFavorite,onShare,feedback,administration,children}:CollectionDetailViewProps){
 return <>
  {header(<>
   <IconButton label={trUi(favorite?'Убрать из любимого':'В любимое')} active={favorite} disabled={actionsDisabled||!onFavorite} onClick={onFavorite}><Heart fill={favorite?'currentColor':'none'}/></IconButton>
   <IconButton label={trUi('Поделиться')} disabled={actionsDisabled||!onShare} onClick={onShare}><Share2/></IconButton>
  </>)}
  <CatalogProfileHero kind="playlist" title={title} eyebrow={trUi('Подборка')} artwork={<CollectionCardCover id={id} title={title} coverUrl={coverUrl}/>} summary={summary}/>
  {feedback}
  {administration}
  {children}
 </>;
}
