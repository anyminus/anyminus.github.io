import {Fragment,useLayoutEffect,useRef} from 'react';
import {wordPaint} from './wordTiming.mjs';

// The unfilled part remains readable. Movement is driven only by media time.
const wave='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" preserveAspectRatio="none"><path fill-opacity=".68" d="M0 0H300V200H0Z"/><path d="M0 0H150q6 12 0 25t0 25t0 25t0 25t0 25t0 25t0 25t0 25H0Z"/></svg>')+'")';
export type WordTiming={text:string;startMs:number;endMs:number};
type Props={line:{text:string;words?:WordTiming[]};playing:boolean;clock:()=>number;position:number};

export function TimedLine({line,playing,clock,position}:Props){
 const {text,words}=line;
 const root=useRef<HTMLSpanElement>(null);
 const liveClock=useRef(clock);liveClock.current=clock;
 const repaint=useRef<()=>void>(()=>{});
 useLayoutEffect(()=>{
  if(!words||!root.current)return;
  const nodes=Array.from(root.current.children) as HTMLElement[];
  if(nodes.length!==words.length)return;
  const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let frame=0;let previous:string[]=[];
  function paint(){
   const ms=liveClock.current();
   for(let i=0;i<words!.length;i++){
    const style=wordPaint(words![i],ms,!!media?.matches);
    const key=style.state+' '+style.position;
    if(key===previous[i])continue;
    const node=nodes[i];
    node.dataset.wordState=style.state;
    node.style.opacity=String(style.opacity);
    const mask=style.state==='filling'?wave:'none';
    node.style.maskImage=mask;node.style.webkitMaskImage=mask;
    node.style.maskPosition=style.position;node.style.webkitMaskPosition=style.position;
    previous[i]=key;
   }
  }
  function tick(){paint();if(playing)frame=requestAnimationFrame(tick)}
  function motionChanged(){previous=[];paint()}
  repaint.current=paint;tick();
  media?.addEventListener?.('change',motionChanged);
  return ()=>{repaint.current=()=>{};cancelAnimationFrame(frame);media?.removeEventListener?.('change',motionChanged)};
 },[words,playing]);
 useLayoutEffect(()=>{if(!playing)repaint.current()},[playing,position]);
 if(!words)return <>{text}</>;
 const parts=text.split(/(\S+)/u);
 return <span ref={root} data-word-timing="true">{parts.map((part,i)=>i%2===0?<Fragment key={i}>{part}</Fragment>:
  <span key={i} style={{display:'inline-block',maxWidth:'100%',overflowWrap:'anywhere',maskSize:'300% 200%',WebkitMaskSize:'300% 200%',maskRepeat:'no-repeat',WebkitMaskRepeat:'no-repeat'}}>{part}</span>)}</span>;
}
