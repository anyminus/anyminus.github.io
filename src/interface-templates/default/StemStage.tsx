import {mountMic} from './chromeMic.mjs';
import {createPortal} from 'react-dom';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {t} from '../../i18n.mjs';
import type {DownloadProgress} from '../../stemDownload';
import './styles/stem-stage.css';

type Props={active:boolean;progress:DownloadProgress|null;children:ReactNode};
export function StemStage({active,progress,children}:Props){
 return active?<Microphone progress={progress}>{children}</Microphone>:<>{children}</>;
}

function Microphone({progress,children}:Omit<Props,'active'>){
 const [details,setDetails]=useState(false);
 const taps=useRef<number[]>([]);
 const id='mic'+useId().replace(/:/g,'');
 function tap(){
  const now=performance.now();
  const recent=[...taps.current.filter(time=>now-time<=1500),now];
  taps.current=recent.length===3?[]:recent;
  if(recent.length===3)setDetails(open=>!open);
 }
 const stems=progress?.stems??[];
 const total=stems.every(s=>s.total!==null)?stems.reduce((n,s)=>n+(s.total??0),0):0;
 const received=stems.reduce((n,s)=>n+s.received,0);
 const level=(progress?.phase==='decoding'||progress?.phase==='done')?1:total?Math.min(1,received/total):0;
 const canvas=useRef<HTMLCanvasElement>(null);
 const current=useRef(level);
 useEffect(()=>{current.current=level},[level]);
 useEffect(()=>{
  const node=canvas.current;
  if(!node||details)return;
  let dispose:(()=>void)|undefined;
  function stop(){
   dispose?.();
   dispose=undefined;
   node?.removeAttribute('data-ready');
  }
  node.addEventListener('webglcontextlost',stop);
  try{dispose=mountMic(node,current)}catch{stop()}
  return ()=>{node.removeEventListener('webglcontextlost',stop);stop()};
 },[details]);
 const [chrome,edge,slot,shine]=['chrome','edge','slot','shine'].map(name=>'url(#'+id+name+')');
 // Follow the stand's elliptical rim, then the tilted grille.
 const y=748-762*level;
 const head=Math.max(0,Math.min(1,(465-y)/110));
 const foot=Math.max(0,Math.min(1,(y-540)/60));
 const depth=10+66*foot+28*head;
 const tilt=42*head;
 const arc='M480 '+(-depth-tilt)+' Q640 '+depth+' 800 '+(tilt-depth);
 const offset={transform:'translateY('+y+'px)'};
 const label=t('Загрузка аудиодорожек');
 const button=<button type="button" className="stem-mic" data-details={details} data-full={level===1}
  onClick={tap} aria-expanded={details} aria-label={label+(total?' '+Math.floor(level*100)+'%':'')}>
  {!details&&<canvas ref={canvas} aria-hidden="true"/>}
  <svg viewBox="488 24 306 681" aria-hidden="true">
   <defs>
    <linearGradient id={id+'chrome'} x2="1" y2=".04">
     <stop stopColor="#495364"/><stop offset=".09" stopColor="#eef6ff"/><stop offset=".17" stopColor="#607085"/><stop offset=".29" stopColor="#ffffff"/><stop offset=".42" stopColor="#c6d3e2"/><stop offset=".54" stopColor="#263140"/><stop offset=".65" stopColor="#8999ad"/><stop offset=".8" stopColor="#ffffff"/><stop offset=".94" stopColor="#d3e1f3"/><stop offset="1" stopColor="#485367"/>
    </linearGradient>
    <linearGradient id={id+'edge'} x2=".12" y2="1">
     <stop stopColor="#f8fbff"/><stop offset=".2" stopColor="#a1afc2"/><stop offset=".38" stopColor="#364353"/><stop offset=".5" stopColor="#fff"/><stop offset=".63" stopColor="#f3faff"/><stop offset=".78" stopColor="#718196"/><stop offset="1" stopColor="#c6d5e7"/>
    </linearGradient>
    <linearGradient id={id+'slot'}>
     <stop stopColor="#080d16"/><stop offset=".19" stopColor="#455263"/><stop offset=".34" stopColor="#a1b2c7"/><stop offset=".56" stopColor="#0c111a"/><stop offset=".87" stopColor="#010409"/><stop offset="1" stopColor="#273342"/>
    </linearGradient>
    <radialGradient id={id+'shine'} cx=".77" cy=".2" r=".7">
     <stop stopColor="white"/><stop offset=".35" stopColor="#eef8ff" stopOpacity=".65"/><stop offset="1" stopColor="#b2d1f6" stopOpacity="0"/>
    </radialGradient>
    <g id={id+'shape'} strokeLinejoin="round" strokeLinecap="round">
     <path fill={chrome} stroke="#75849a" d="M529 620Q528 674 550 683C600 715 742 709 745 654L746 620Z"/>
     <ellipse cx="637" cy="622" rx="108" ry="45" fill={slot}/>
     <ellipse cx="637" cy="617" rx="106" ry="44" fill={edge} stroke="#ffffff" strokeWidth="4"/>
     <ellipse cx="637" cy="615" rx="102" ry="41" fill={shine} transform="rotate(6 637 615)"/>
     <path fill={chrome} stroke="#465363" d="M601 584V610C603 629 671 630 673 610V584Z"/>
     <path d="M602 607Q635 623 672 607M605 588Q635 601 669 588" fill="none" stroke="#f5faff" strokeWidth="4"/>
     <path d="M607 582V521Q609 485 627 484H646Q667 487 666 521V582Q640 598 607 582" fill={chrome} stroke="#8291a3"/>
     <path d="M569 373L553 450Q551 485 589 492L649 506Q677 485 686 396Z" fill={edge} stroke="#606e80"/>
     <path d="M587 384L572 447Q565 483 613 489L628 428L652 432L661 387Z" fill={slot}/>
     <path d="M582 421L632 431Q608 470 624 490L596 484Q563 473 582 421" fill={edge}/>
     <path d="M656 390L634 467L649 505Q676 484 686 395Z" fill={chrome}/>
     <ellipse cx="660" cy="465" rx="11" ry="15" fill={edge} stroke="#3f4b60" strokeWidth="2"/>
     <path d="M648 41Q748 31 787 119Q799 144 781 199L736 346Q720 403 683 404L567 381Z" fill={chrome} stroke="#78879b"/>
     <path d="M648 41Q748 31 787 119Q799 144 781 199L736 346Q720 403 683 404L567 381Z" fill={shine}/>
     {Array.from({length:9},(_,i)=><path key={i} transform={'translate('+(-6*i)+' '+(18*i)+')'} d="M757 153Q778 173 781 192L779 201Q767 179 753 166Z" fill={slot} stroke="#deeaff"/>)}
     <path d="M491 266L550 83Q572 22 652 27Q692 25 720 51Q777 60 751 132L686 337Q656 415 570 379Q474 349 491 266Z" fill={chrome} stroke="#9aabbe" strokeWidth="2"/>
     <path d="M491 266L550 83Q572 22 652 27Q692 25 720 51Q777 60 751 132L686 337Q656 415 570 379Q474 349 491 266Z" fill={shine}/>
     <path d="M726 57Q763 69 742 128L678 333Q654 394 575 372" fill="none" stroke="#f6fbff" strokeWidth="6"/>
     {Array.from({length:9},(_,i)=><g key={i} transform={'translate('+(-6.9*i)+' '+(20.3*i)+')'}>
      <path d="M552 98Q591 70 659 89Q692 96 732 124L728 137Q656 90 600 95L595 107Q569 103 547 111Z" fill={chrome}/>
      <path d="M559 97Q567 85 596 83L593 94Q575 94 559 99ZM608 82Q674 86 732 124L728 136Q671 98 605 94Z" fill={slot} stroke="#e1ebfa" strokeWidth="1.6"/>
      <path d="M608 85Q671 87 730 126" fill="none" stroke="#111724" strokeWidth="3"/>
     </g>)}
     {Array.from({length:6},(_,i)=><g key={i}>
      <path transform={'translate('+(17*i)+' '+(Math.abs(i-2)*2)+')'} d="M561 65Q571 35 595 30Q579 37 573 64Q568 69 561 65" fill={slot} stroke="#dce9ff"/>
      <path transform={'translate('+(17*i)+' '+(i*3)+')'} d={'M499 268Q491 '+(316-i*3)+' 523 '+(342-i*2)+'Q501 309 508 269Q504 260 499 268'} fill={slot} stroke="#dce9ff" strokeWidth="2"/>
     </g>)}
     <g transform="rotate(29 568 168)">
      <ellipse cx="572" cy="170" rx="19" ry="30" fill={slot}/>
      <ellipse cx="567" cy="168" rx="17" ry="29" fill="#e8f2ff" stroke="white" strokeWidth="2"/>
      <ellipse cx="567" cy="168" rx="17" ry="29" fill={shine}/>
     </g>
    </g>
    <clipPath id={id+'fill'}>
     <path className="stem-level" style={offset} d={arc+' V850H480Z'}/>
    </clipPath>
    <mask id={id+'surface'} maskUnits="userSpaceOnUse" x="488" y="24" width="306" height="681" style={{maskType:'alpha'}}>
     <use href={'#'+id+'shape'}/>
    </mask>
   </defs>
   <use href={'#'+id+'shape'} style={{filter:'grayscale(1) contrast(.38) brightness(.52)'}} opacity=".58"/>
   <use href={'#'+id+'shape'} clipPath={'url(#'+id+'fill)'}/>
   <g mask={'url(#'+id+'surface)'} fill="none" pointerEvents="none">
    <g className="stem-level" style={offset}>
     <path d={arc} stroke="#bce6ff" strokeWidth="15" opacity=".32"/>
     <path d={arc} stroke="#f4fcff" strokeWidth="4"/>
    </g>
   </g>
  </svg>
 </button>;
 return details?<>{button}{children}</>:createPortal(button,document.body);
}
