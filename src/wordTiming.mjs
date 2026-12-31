// Display-only optional intervals. The authoritative line owns text and spacing.
export function withWordTiming(line,words,until){
 if(!Number.isSafeInteger(until)||until<=line.startMs||!Array.isArray(words)||!words.length||words.length>256)return line;
 const tokens=line.text.match(/\S+/gu)??[];
 if(tokens.length!==words.length)return line;
 let last=line.startMs;
 const clean=[];
 for(let i=0;i<tokens.length;i++){
  const w=words[i];
  if(!w||w.text!==tokens[i]||!Number.isSafeInteger(w.startMs)||!Number.isSafeInteger(w.endMs)||
     w.startMs<last||w.endMs<=w.startMs||w.endMs>until)return line;
  clean.push({text:tokens[i],startMs:w.startMs,endMs:w.endMs});
  last=w.endMs;
 }
 return {...line,words:clean};
}
export function wordFill(word,ms){
 return Math.max(0,Math.min(1,(ms-word.startMs)/(word.endMs-word.startMs)));
}
// Static whole-word states for reduced motion; no mask position or wall-clock
// animation. In normal mode only the in-progress word uses the soft wave.
export function wordPaint(word,ms,reduce=false){
 const fill=wordFill(word,ms);
 if(ms<word.startMs)return {state:'pending',opacity:.68,position:''};
 if(reduce||fill>=1)return {state:'filled',opacity:1,position:''};
 return {state:'filling',opacity:1,position:(77-54*fill)+'% '+(50+46*Math.sin(ms/430))+'%'};
}
