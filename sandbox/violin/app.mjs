import { arrangement, timeAt, tickAt, changeAt } from './score.mjs';
import { createSound } from './sound.mjs?v=mix7840';
import { createScene, shots } from './scene.mjs?v=studio4';
import { planStrokes } from './strokes.mjs';
import { parseMidi, MAX_MIDI_BYTES } from './midi.mjs';
import { makeBookmark } from './original.mjs';

const $=id=>document.getElementById(id);
const score=arrangement(), open=[55,62,69,76], letters='GDAE';
const name=n=>['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B'][n%12]+(Math.floor(n/12)-1);
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
function report(e){$('error').hidden=false;$('error').textContent=e.message}
let scene,core,ctx,sound,sequence=score,origin=0,pos=0,rate=1,playing=false,cursor={},manual=null;
let pendingKey=null;
let string=2, pitch=69, lastDemo=-1, auto=false, shot=0, stroke=0, pending=0;
try{scene=createScene($('gl'))}catch(e){report(e)}
fetch('./string.wasm').then(r=>r.arrayBuffer()).then(b=>WebAssembly.instantiate(b)).then(r=>{
 core=r.instance.exports;$('wasm').textContent='C++ · WebAssembly';
}).catch(()=>{$('wasm').textContent='Упрощённый режим'});
const small=matchMedia('(max-width:920px), (max-height:530px)');
function panel(on){
 document.body.classList.toggle('wide',!on);$('panel').hidden=!on;
 $('more').setAttribute('aria-expanded',String(on));
}
panel(!small.matches);small.onchange=()=>panel(!small.matches);
$('more').onclick=()=>panel($('panel').hidden);
const tabs=[...$('tabs').children],sections=[...document.querySelectorAll('section')];
function tab(i){
 tabs.forEach((el,j)=>{pressed(el,j===i);sections[j].hidden=i!==j});
}
tabs.forEach((el,i)=>el.onclick=()=>tab(i));tab(3);
const buttons=shots.map((label,i)=>{
 const b=document.createElement('button');b.textContent=label;
 b.onclick=()=>view(i,false);document.querySelector('nav').append(b);return b;
});
function view(i,demo){
 auto=demo;shot=i;scene?.view(i);pressed($('demo'),auto);
 buttons.forEach((el,j)=>pressed(el,i===j));
}
view(0,false);
$('demo').onclick=()=>{view(shot,!auto);lastDemo=-1;if(auto&&!playing)start()};
let bowPath;
function plan(){bowPath=planStrokes(sequence.violin,$('bowSpeed').valueAsNumber,rate)}
if(new URLSearchParams(location.search).get('model')==='physical'){
 $('tone').value='bow10';
 $('pianoTone').value='physical';
}
const controls={force:' Н',contact:' мм',bowSpeed:' м/с',tilt:'°',violin:' %',piano:' %',pedal:' %',resonance:' %',width:' %',air:' %',room:' %',echo:' %',delay:' мс',feedback:' %',volume:' %',speed:' %'};
function levels(){
 for(const [id,suffix] of Object.entries(controls)){
   const el=$(id);el.nextElementSibling.textContent=el.value.replace('.',',')+suffix;
 }
 const level=id=>($(id+'On')?.checked??true)?$(id).valueAsNumber/100:0;
 sound?.setMix(level('violin'),level('piano'),$('room').valueAsNumber/100);
 sound?.setEcho(level('echo'),$('delay').valueAsNumber,level('feedback'));
 sound?.setBow($('force').valueAsNumber,$('contact').valueAsNumber,$('bowSpeed').valueAsNumber,$('tilt').valueAsNumber);
 sound?.setSpace($('mic').value,level('volume'),$('vibrato').checked);
 sound?.setTone($('tone').value);
 const mode=$('pianoTone').value;
 sound?.setPiano(mode,level('pedal'),level('resonance'));
 $('pedal').disabled=$('resonance').disabled=mode==='old';
 $('resonance').disabled ||= level('pedal')===0;
 $('pianoSettings').hidden=mode==='old'||sequence!==score;
 sound?.setWidth(level('width'));
 sound?.setAir(level('air'));
 $('width').disabled=$('air').disabled=!['hall','concert','bow','bow10','hybrid','mix22','mix38'].includes($('tone').value);
 sound?.setVarnish($('varnish').checked);
 pressed($('mute'),$('pianoOn').checked);
}
for(const id of [...Object.keys(controls),'mic','vibrato','varnish','pianoOn','violinOn'])$(id).oninput=levels;
$('bowSpeed').addEventListener('input',plan);
function toneStatus(){
 if(!sound)return;
 const mode=$('tone').value;
 const labels={hybrid:'v9 + VSCO · 78/40',mix22:'v9 + VSCO · 78/22',mix38:'v9 + VSCO · 62/38',hall:'VSCO · v8',concert:'VSCO · v7',studio:'VSCO · Стереозал',legacy:'VSCO · v4'};
 $('soundInfo').textContent=mode==='bow10'?'Волновод · v10':mode==='bow'?'Волновод · v9':mode==='model'?'Модель струн':sound.hasSamples()?labels[mode]:['hybrid','mix22','mix38'].includes(mode)?'Волновод · v9':'Синтез';
}
$('gl').addEventListener('handerror',()=>{
 $('hands').value='robot';$('hands').options[0].disabled=true;
});
let loadingViolin,loadingPiano;
function violinBank(){
 if(!sound||['bow','bow10','model'].includes($('tone').value)||!$('violinOn').checked)return;
 if(!loadingViolin){
   $('soundInfo').textContent='Загрузка…';
   loadingViolin=sound.ready.then(toneStatus);
 }
 return loadingViolin;
}
$('violinOn').onchange=()=>{if(playing)violinBank()};
function pianoStatus(){
 const mode=$('pianoTone').value;
 const n=sound?.grandCount()??0;
 $('pianoInfo').textContent=mode==='physical'?'Физическая модель':
   !loadingPiano?'Yamaha C5':n===16?'Yamaha C5 · 16/16':n?'Yamaha C5 · '+n+'/16':
   pianoLoaded?(mode==='old'?'Синтез':'Физическая модель'):'Загрузка…';
}
let pianoLoaded=false;
pianoStatus();
function pianoBank(){
 if(!sound||sequence!==score||$('pianoTone').value==='physical'||!$('pianoOn').checked)return;
 loadingPiano??=sound.grandReady.then(()=>{pianoLoaded=true;pianoStatus()});
 pianoStatus();
 return loadingPiano;
}
function changeVoice(){
 levels();toneStatus();pianoStatus();
 if(playing){sound.prepare();violinBank();pianoBank();restart(now())}else pause();
}
$('tone').onchange=$('pianoTone').onchange=changeVoice;
function togglePiano(){
 levels();
 if(playing&&$('pianoOn').checked)pianoBank();
}
$('pianoOn').onchange=togglePiano;
$('mute').onclick=()=>{$('pianoOn').checked=!$('pianoOn').checked;togglePiano()};
levels();
$('defaults').onclick=()=>{
 const position=now();
 if(!playing)pause();
 for(const id of Object.keys(controls))$(id).value=$(id).defaultValue;
 for(const id of ['violinOn','pianoOn','vibrato','varnish'])$(id).checked=$(id).defaultChecked;
 for(const id of ['tone','pianoTone','mic','hands'])$(id).selectedIndex=Array.from($(id).options).findIndex(o=>!o.disabled);
 rate=$('speed').valueAsNumber/100;
 plan();levels();toneStatus();pianoStatus();if(playing){sound.prepare();violinBank();pianoBank()}response();restart(position);
 $('defaults').textContent='Параметры сброшены';
 setTimeout(()=>{$('defaults').textContent='Сбросить параметры'},1400);
};
// The start lead must not replay a note immediately before the seek point.
function now(){return playing?Math.max(pos,Math.min(sequence.duration,(ctx.currentTime-origin)*rate)):pos}
function indicator(){
 $('play').setAttribute('aria-label',playing?'Пауза':'Играть');
 $('play').querySelector('path').setAttribute('d',playing?'M5 3H10V21H5Z M14 3H19V21H14Z':'M6 3L21 12 6 21Z');
}
async function ready(manualOnly=false){
 if(!ctx){
   ctx=new AudioContext();sound=createSound(ctx);levels();
   toneStatus();
 }
 if(ctx.state!=='running')await ctx.resume();
 sound.prepare();
 const need=[];
 const strings=violinBank();
 if(strings&&!sound.hasSamples())need.push(strings);
 if(!manualOnly){
   const bank=pianoBank();
   if(bank&&!pianoLoaded)need.push(bank);
 }
 if(need.length)await Promise.race([Promise.all(need),new Promise(resolve=>setTimeout(resolve,3200))]);
}
function schedule(){
 if(!playing)return;
 const t=now();
 if(t>=sequence.duration){release();return}
 for(const part of ['violin','piano']){
   const events=sequence[part];
   while(cursor[part]<events.length && events[cursor[part]].start<=t+.28*rate){
     const e=events[cursor[part]++],from=Math.max(t,e.start),len=e.start+e.duration-from;
     if(len>.005){
       const motion=part==='piano' ? sound.phrasing(events,cursor[part]-1,rate) : undefined;
       sound.schedule(part,e.midi,origin+from/rate,len/rate,e.velocity,undefined,(from-e.start)/rate,motion);
     }
   }
 }
}
function restart(t){
 pos=Math.min(sequence.duration,Math.max(0,t));
 if(!playing){if(!manual)sound?.stop();return}
 sound.stop();cursor={violin:0,piano:0};
 // Leave time to calculate the first chord before the audio clock catches up.
 const lead=['bow','bow10','hybrid','mix22','mix38'].includes($('tone').value)||$('pianoTone').value==='physical' ? .095 : .035;
 origin=ctx.currentTime+lead-pos/rate;schedule();
}
function release(){
 if(!['hall','bow','bow10','hybrid','mix22','mix38'].includes($('tone').value)&&manual)return pause();
 pendingKey=null;pending++;pos=now();playing=false;manual=null;sound?.release();indicator();
}
function pause(){
 pendingKey=null;pending++;pos=now();playing=false;manual=null;sound?.stop();indicator();
}
async function start(){
 pendingKey=null;
 const token=++pending;
 $('play').setAttribute('aria-busy','true');
 try{await ready()}catch(e){report(e);return}
 finally{$('play').removeAttribute('aria-busy')}
 if(token!==pending)return;
 manual=null;playing=true;restart(pos>=sequence.duration?0:pos);indicator();
}
$('play').onclick=()=>playing?pause():start();
$('sing').addEventListener('click',pause);
$('speed').oninput=()=>{const t=now();rate=$('speed').valueAsNumber/100;plan();levels();restart(t)};
$('first').onclick=()=>{restart(sequence.violin[0].start);if(!playing)start();if(small.matches)panel(false)};
$('seek').oninput=()=>restart($('seek').valueAsNumber);
setInterval(schedule,38);
function setScore(value,title){
 pause();sequence=value;pos=stroke=0;plan();$('seek').max=value.duration;
 $('sing').hidden=value!==score;
 $('title').textContent=title||'Скрипка и «Фраер»';
 $('byline').textContent=value===score?'Михаил Круг · Скрипка и фортепиано':'Локальная партия MIDI';
 $('pianoChoice').hidden=value!==score;
 $('pianoSettings').hidden=value!==score||$('pianoTone').value==='old';
 for(const id of ['piano','pianoOn','mute'])$(id).disabled=value!==score;
 $('mute').hidden=value!==score;$('parts').hidden=value===score;
}
$('reset').onclick=()=>{setScore(score);$('file').value='';$('midiInfo').textContent='Файл остаётся на устройстве.'};
setScore(score);
let parts=[];
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return;
 try{
   if(f.size>MAX_MIDI_BYTES)throw Error('Выберите MIDI размером до 2 МБ.');
   parts=parseMidi(await f.arrayBuffer());
   $('part').replaceChildren(...parts.map((p,i)=>new Option(p.name,i)));
   $('part').selectedIndex=Math.max(0,parts.findIndex(p=>/violin|скрип/i.test(p.name)));
   $('part').onchange();
 }catch(e){$('midiInfo').textContent=e.message}
};
$('part').onchange=()=>{
 const part=parts[$('part').selectedIndex], notes=[];
 for(const event of part.notes){
   const next={...event,start:event.start-part.notes[0].start};
   while(next.midi<55) next.midi+=12;
   while(next.midi>96) next.midi-=12;
   const prev=notes.at(-1);
   if(prev&&prev.start===next.start){if(next.midi>prev.midi)notes[notes.length-1]=next;continue}
   if(prev)prev.duration=Math.min(prev.duration,next.start-prev.start);
   notes.push(next);
 }
 setScore({violin:notes,piano:[],duration:notes.at(-1).start+notes.at(-1).duration},part.name);
 $('midiInfo').textContent='Нот в партии — '+notes.length+'. Диапазон G3–C7, крайние ноты перенесены по октавам.';
};
$('bookmark').href=makeBookmark(score);
$('bookmark').onclick=e=>{e.preventDefault();$('bookmark').textContent='Перетащите на панель закладок'};
function select(n,s=open.findLastIndex(x=>x<=n)){
 pitch=n;string=s;
 $('note').value=n-open[s];$('pitch').textContent=name(n);
 Array.from($('strings').children).forEach((b,i)=>pressed(b,i===s));
 $('sname').textContent='Струна '+letters[s];$('nt').textContent=name(n);
 $('hz').textContent=(440*2**((n-69)/12)).toFixed(1)+' Гц';
}
select(69);
Array.from($('strings').children).forEach((b,i)=>b.onclick=()=>{pause();select(open[i],i)});
$('note').oninput=()=>{pause();select(open[string]+Number($('note').value),string)};
async function down(id,n,s){
 pause();pendingKey=id;const token=pending;select(n,s);
 try{await ready(true)}catch(e){report(e);return}
 if(token!==pending)return;
 pendingKey=null;manual={id,t:ctx.currentTime};sound.schedule('violin',pitch,manual.t,15,Math.min(.98,.5+Number($('force').value)*.4),open[string]);
}
function lift(id){
 if(manual?.id===id)release();
 else if(pendingKey===id)pause();
}
const hold=$('manual');
hold.onpointerdown=e=>{hold.setPointerCapture(e.pointerId);down('pointer',pitch,string)};
hold.onlostpointercapture=()=>lift('pointer');
hold.onkeydown=e=>{if(!e.repeat&&['Space','Enter'].includes(e.code)){e.preventDefault();down('button',pitch,string)}};
hold.onkeyup=e=>{if(['Space','Enter'].includes(e.code))lift('button')};
const keyboard='zsxdcvgbhnjmq2w3er5t6y7uiop';
window.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT/.test(e.target.tagName))return;
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click();return}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
   e.preventDefault();restart(now()+(e.shiftKey?5:1)*(e.code==='ArrowRight'?1:-1));return;
 }
 const k=keyboard.indexOf(e.code.replace(/^(Key|Digit)/,'').toLowerCase());if(k>=0)down(e.code,55+k+(k>22?k-23:0));
});
window.addEventListener('keyup',e=>lift(e.code));
window.addEventListener('pagehide',pause);
window.addEventListener('blur',()=>{if(manual||pendingKey)pause()});

function plot(id,fn){
 const el=$(id),ctx=el.getContext('2d'),w=el.width,h=el.height;
 ctx.clearRect(0,0,w,h);ctx.strokeStyle='#ffffff19';ctx.lineWidth=1;
 for(let i=1;i<10;i++){ctx.beginPath();ctx.moveTo(i*w/10,0);ctx.lineTo(i*w/10,h);ctx.stroke()}
 ctx.beginPath();ctx.strokeStyle='#f25a69';ctx.lineWidth=3;
 for(let x=0;x<=w;x+=3)ctx.lineTo(x,h*(.5-fn(x/w)*.44));ctx.stroke();
}
let smoothedString=2,smoothedStroke=-92,frameTime=0;
function frame(ms){
 const t=now(),tick=tickAt(t),own=sequence===score;
 if(auto&&playing&&lastDemo!==Math.floor(t/6)){
   lastDemo=Math.floor(t/6);view([0,1,2,3,6,4,7,5][lastDemo%8],true);
 }
 if(manual&&ctx.currentTime-manual.t>=15)release();
 const list=sequence.violin;
 let lo=0,hi=list.length;
 while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].start<=t)lo=mid+1;else hi=mid}
 const note=list[lo-1], active=note&&t<note.start+note.duration;
 if(note&&!manual&&(playing||pos>0)&&pitch!==note.midi)select(note.midi);
 const on=Boolean(manual||playing&&active&&$('violinOn').checked);
 if(manual)stroke=110*Math.sin((ctx.currentTime-manual.t)*$('bowSpeed').valueAsNumber/.11);
 else stroke=bowPath(lo-1,t);
 const stop=core?core.stopRatio(pitch-open[string]):1-2**(-(pitch-open[string])/12);
 const contact=$('contact').valueAsNumber;
 const dt=Math.max(.001,(ms-frameTime)/1000);frameTime=ms;
 const follow=(x,target,k)=>Math.abs(x-target)<.002?target:target+(x-target)*Math.exp(-dt*k);
 smoothedString=follow(smoothedString,string,42);
 smoothedStroke=follow(smoothedStroke,stroke,62);
 scene?.render({s:smoothedString,stop,stroke:smoothedStroke,playing:on,robot:$('hands').value!=='off',human:$('hands').value==='skin',
   time:ms*.001,phase:on?ms*.0016%1:0,force:$('force').valueAsNumber,
   contact,tilt:$('tilt').valueAsNumber,modeShape:core?.displacement,spread:0,varnish:$('varnish').checked});
 $('seek').value=t;$('seek').style.setProperty('--progress',(t/sequence.duration*100)+'%');
 $('bar').textContent=own?'Такт '+Math.min(91,1+Math.floor(tick/16))+' из 91 · ♩ '+Math.round((t<changeAt?94:134)*rate):'Нота '+lo+' / '+list.length;
 $('clock').textContent=clock(t)+' / '+clock(sequence.duration);
 if(!sections[0].hidden||!sections[1].hidden){
   $('info').textContent=on?'Струна '+letters[string]+' · '+name(pitch):'Смычок не на струне';
   $('length').textContent=(328*(1-stop)).toFixed(1)+' мм';$('finger').textContent=(328*stop).toFixed(1)+' мм';
   plot(sections[0].hidden?'stringView':'wave',x=>on?(core?core.displacement(ms*.0016%1,x,contact/(328*(1-stop)),.06):Math.sin(Math.PI*x)*Math.sin(ms*.01))*Math.min(1,Number($('force').value)):0);
 }
 requestAnimationFrame(frame);
}
function response(){
 const q=$('varnish').checked?45:63;
 plot('modes',x=>-.86+1.6*[251,385,448,540].reduce((v,hz)=>v+1/(1+(2*q*((170+460*x)/hz-1))**2),0));
}
$('varnish').addEventListener('input',response);response();requestAnimationFrame(frame);
