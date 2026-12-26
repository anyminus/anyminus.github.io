import { piano } from './piano.mjs';

// Vocal staff from the five supplied spreads. Each pair is pitch + sixteenths.
// _ = rest, ~ = extend the preceding note. Omitted bar tails are silent.
const key = {A:57, s:61, d:62, e:64, f:65, g:67, a:69, b:70, c:72, S:73, D:74, E:76};
const call='_4f2f2f2e2d2s2', reply='d4_4a4g4', pickup='f4_8f2g1f1';
const line='a4_1a1a2c2b2a2g2';
export const bars = [
  '', '_4f2f1f1e4d2s1d1','~4','_4a2a1c3b2b2b1a1','~4_1a2a1c3b1a1g1f2','~4',
  '_4f2f1f3A2s1s2d1','~4','_4f2f1f3e2d1s1d2','~4',
  '_4a4a2c2b1b1b1a1','~4_2a1a1c2b4a1g1','f4','_4f2f1f3e2d2s1d1','~4',
  '',call,reply,'f2a4a2c2b1b3b2','a3a3a2c2b2a1g3',
  pickup,'~2f4f2f2e2d2s2','d4',call,reply,'f4a2a2c2b2b1b1b2','a4a2a1c3b2a2g2',
  pickup,'~2a4g2f3e1d2s2','d4',call,reply,'f4a2a2c3b2b1b2',line,
  pickup,'~4a2d2a2e2e2s2','d4','_4a2a2c2b2a2g2','a4_4a4g4','f4a1a3c2b3b1b2',
  'a4a1a3c2b2a2g1f1','~4_8f2g1f1','~4a2a2a2d2d2s2','d4',
  '_4c1b3a3g1S4','s2d6a4g4','f2a4a2a2c2b2b1b1',line,pickup,'~4f2f2f2e2d2s2',
  'd4',call,reply,'f4a2a2c3b1b2b2',line,pickup,'~4f2f1f3e2d2s1d1','~4',
  '_2f4f2f2e2d2s2',reply,'f2a4a2a2c1b1b2b2','a4a2a2c2b2a2g2',
  pickup,'~4f2f2f2e2d2s1d1','~4','_4a2a2S2a2S2E2','D4_2a2a4g4','f2a4a2c2b2b2b2',
  'a4a2a2c2b2a2g2',pickup,'~4a2a2S2a3b1S2','D4',call,'d4',
  '_4a2a2c2b2a4','a4a2c2b3a1a2a2','g2f6','_4D2D2E3a2S1S2','D4'
];
// The last twelve measures have only pitched piano notes. Spoken cues omitted.
const eighths = (...seq) => seq.map((v,i)=>[i*2,2,...[v].flat()]);
const dm = eighths(38,[53,57],45,[53,57],38,[53,57],45,[53,57]);
const a7 = eighths(45,[52,57],45,[52,57],46,[52,55],49,[52,55]);
const cadence = [...eighths([70,74],64,[65,70],70,[61,69],[62,69]),
  [12,1,76],[13,1,74],[14,1,70],[15,1,67]];
const descend = [[0,2,67],[2,2,60,72],[4,2,60,72],[6,2,60,72],[8,2,59,70],
  [10,2,57,69],[12,1,56,68],[13,1,57,69],[14,2,57,69]];
const outro = [
  [...dm,...eighths(62,[69,77],[69,77],[69,77],76,74),[12,1,69,73],[13,3,69,74]],
  [...eighths(50,[53,57],45,[53,57],49,[52,55],45,[52,55]),[0,8,69,74],[8,4,69,72],[12,4,67,76]],
  [...dm,...eighths([65,74],[69,76],[69,76],[72,79],[70,77],[69,77]),[12,1,67,77],[13,3,69,76]],
  [...dm,...eighths([67,70,76],[65,74],[67,76],[70,79],[69,77],[67,76]),[12,1,65,74],[13,3,65,69,72]],
  [...a7,...cadence],
  [...a7,...descend],
  [...dm,...eighths([62,69],62,65,69,[65,74]),[12,1,81],[13,1,76],[14,1,72],[15,1,70]],
  [...dm,...eighths([65,74],[65,74],[67,76],[70,79],[69,77],[67,76]),[12,1,65,74],[13,3,65,69,72]],
  [...a7,...cadence],
  [...a7,...descend],
  [...dm,...eighths([62,69],62,65,67,67,62,65,67)],
  [[0,4,38,50,62,65,74]]
];
export const measures=[...piano,...outro];
const change=14*16+8;
export const timeAt=tick=>Math.min(change,tick)*15/94+Math.max(0,tick-change)*15/134;
export const changeAt=timeAt(change);
export const tickAt=t=>Math.min(change,t*94/15)+Math.max(0,t-changeAt)*134/15;
const note=(start,duration,midi,velocity)=>({start:timeAt(start),duration:timeAt(start+duration)-timeAt(start),midi,velocity});
export function arrangement(){
  const violin=[], keys=[];
  bars.forEach((bar,i)=>{
    let t=i*16;
    for(let j=0;j<bar.length;j+=2){
      const k=bar[j], len=Number(bar[j+1]);
      if(k==='~') violin.at(-1).duration=timeAt(t+len)-violin.at(-1).start;
      else if(k!=='_') violin.push(note(t,len,key[k],.74+(t%4===0?.12:0)+(len>=3?.04:0)));
      t+=len;
    }
  });
  measures.forEach((bar,i)=>{
    for(const [offset,len,...pitches] of bar){
      for(const pitch of pitches) keys.push(note(i*16+offset,len,pitch,
        (pitch<52?.66:.73)*(i<15?.86:1)*(offset%4===0?1:.88)));
    }
  });
  keys.sort((a,b)=>a.start-b.start);
  return {violin, piano:keys, duration:timeAt(measures.length*16)};
}
