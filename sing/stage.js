'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const hero=$('.hero'),header=$('header'),menu=$('#burger'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
function toggleMenu(on){
  header.classList.toggle('open',on);
  menu.setAttribute('aria-expanded',on);
}
menu.onclick=()=>toggleMenu(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){toggleMenu(false);menu.focus()}});
function scrollScene(){
  header.classList.toggle('solid',scrollY>30);
  if(!reduce.matches && scrollY<hero.offsetHeight)
    $('.portrait').style.transform='translateY('+scrollY*.14+'px)';
}
addEventListener('scroll',scrollScene,{passive:true});scrollScene();
const panels=all('#steps details'),switches=all('.switcher button');
let active=0,down;
function choose(i){panels[i].open=true}
switches.forEach((s,i)=>s.onclick=()=>choose(i));
$('#screen').onpointerdown=e=>{down=e.clientX; e.target.setPointerCapture(e.pointerId)};
$('#screen').onpointerup=e=>{
  if(Math.abs(e.clientX-down)>35)choose((active+(e.clientX>down?2:1))%3);
  down=undefined;
};
for(const d of panels) d.addEventListener('toggle',()=>{
  if(!d.open)return;
  active=panels.indexOf(d);
  switches.forEach((s,i)=>s.setAttribute('aria-pressed',active===i));
  const key=d.dataset.image;
  const screen=$('#screen');
  screen.src='/sing/media/'+key+'.jpg';
  screen.alt={camera:'Камера AnyMinus',effects:'Настройки звука и эха',share:'Сохранение видео и публикация в Stories'}[key];
  if(!reduce.matches)screen.animate([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420});
});
const dialog=$('dialog'),film=$('video');
for(const button of all('[data-lesson]'))button.onclick=()=>{
  stopSound();
  $('#demoTitle').textContent={'01':'Микшер','03':'Создание караоке','07':'Запись видео','10':'Сохранение клипа'}[button.dataset.lesson];
  $('#error').hidden=true;film.hidden=false;film.removeAttribute('style');
  dialog.showModal();film.src='/sing/media/'+button.dataset.lesson+'.mp4';film.load();
  film.play().catch(()=>{});
};
film.onerror=()=>{if(dialog.open&&film.hasAttribute('src')){film.style.display='none';$('#error').hidden=false}};
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
dialog.onclose=()=>{film.pause();film.removeAttribute('src');film.load()};

// A small original arrangement. All notes are scheduled from one musical clock.
const controls=all('.desk input'),[music,voice,pitch,speed]=controls;
let ac,master,band,singer,clock,mode='',beat=0,next=0;
function settings(){
  controls.forEach((s,i)=>{
    const pct=(s.value-s.min)/(s.max-s.min)*100;
    s.style.setProperty('--v',pct+'%');
    const label=i===2?(s.value>0?'+':'')+s.value+' '+['полутонов','полутон','полутона','полутона','полутона','полутонов'][Math.abs(s.value)]:i===3?(s.value/100).toLocaleString('ru')+'×':s.value+'%';
    s.previousElementSibling.querySelector('output').value=label;
    s.setAttribute('aria-valuetext',label);
  });
  if(mode&&ac){
    band.gain.setTargetAtTime(music.value/100,ac.currentTime,.018);
    singer.gain.setTargetAtTime(voice.value/100,ac.currentTime,.018);
  }
  spectrum(0);
}
controls.forEach(s=>s.oninput=settings);
$('#reset').onclick=()=>{controls.forEach(s=>s.value=s.defaultValue);settings()};
function playNote(key,t,len,level,kind){
  const hz=440*2**((key+Number(pitch.value)-69)/12);
  const a=ac.createOscillator(),v=ac.createGain();
  a.frequency.value=hz;
  if(kind==='vocal'){
    const real=new Float32Array(26),imag=new Float32Array(26);
    for(let i=1;i<26;i++){
      const f=hz*i;
      imag[i]=(.38+1.55*Math.exp(-(((f-740)/190)**2))+.85*Math.exp(-(((f-1190)/170)**2))+.45*Math.exp(-(((f-2480)/230)**2)))/i;
    }
    a.setPeriodicWave(ac.createPeriodicWave(real,imag));
    const vibrato=ac.createOscillator(),depth=ac.createGain();
    vibrato.frequency.value=5.1;depth.gain.value=hz*.005;vibrato.connect(depth).connect(a.frequency);
    vibrato.start(t);vibrato.stop(t+len);
    a.frequency.setValueAtTime(hz*.975,t);a.frequency.exponentialRampToValueAtTime(hz,t+.055);
  }else if(kind==='kick'){
    a.frequency.setValueAtTime(125,t);a.frequency.exponentialRampToValueAtTime(39,t+.15);
  }else if(kind==='bell')a.type='triangle';
  const env=v.gain;
  env.setValueAtTime(0,t);env.linearRampToValueAtTime(level,t+(kind==='vocal'?.06:kind==='pad'?.19:.009));
  if(kind==='vocal'||kind==='pad')env.linearRampToValueAtTime(level*.72,t+len*.72);
  env.exponentialRampToValueAtTime(.0001,t+len);
  a.connect(v).connect(kind==='vocal'?singer:band);a.start(t);a.stop(t+len+.01);
}
function tick(){
  if(next<ac.currentTime-.2)next=ac.currentTime+.01;
  while(next<ac.currentTime+.14){
    const step=60/(94*speed.value/100)/2,b=beat%8,j=Math.floor(beat/8)%4;
    const chord=[[50,57,60,65],[46,53,57,62],[41,48,57,60],[48,55,60,64]][j];
    const melody=[[69,0,72,74,0,72,69,0],[65,0,69,0,67,65,62,0],[65,0,69,72,0,69,67,0],[64,0,67,0,72,0,67,0]][j];
    if(!b)for(const n of chord)playNote(n,next,step*9,.042,'pad');
    if(b%4===0){playNote(chord[0]-12,next,step*3.6,.107,'bass');playNote(0,next,.26,.17,'kick')}
    playNote(chord[[1,2,3,2,1,2,3,2][b]]+12,next,step*2.9,b%2?.026:.048,'bell');
    if(melody[b])playNote(melody[b],next,step*(melody[b+1]?.99:1.99),.155,'vocal');
    beat++;next+=step;
  }
}
function status(){
  $('#ambience').setAttribute('aria-pressed',!!mode);
  $('#ambience span:last-child').textContent=mode?'Звук включён':'Звук выключен';
  $('#listen').setAttribute('aria-pressed',!!mode);
  $('#listen').setAttribute('aria-label',mode?'Приостановить пример':'Включить пример');
}
function stopSound(){
  if(!mode)return;
  clearInterval(clock);mode='';const last=master;last.gain.setTargetAtTime(0,ac.currentTime,.022);
  setTimeout(()=>last.disconnect(),200);status();spectrum(0);
}
async function toggleSound(){
  if(mode){stopSound();return}
  try{
    ac??=new (window.AudioContext||window.webkitAudioContext)();
    await ac.resume();if(mode||dialog.open)return;
    mode='music';master=ac.createGain();master.gain.value=.64;master.connect(ac.destination);
    band=ac.createGain();singer=ac.createGain();band.connect(master);singer.connect(master);
    settings();status();beat=0;next=ac.currentTime+.03;tick();clock=setInterval(tick,42);
  }catch{stopSound();$('#ambience span:last-child').textContent='Звук недоступен';$('.transport small').textContent='Звук недоступен в этом браузере'}
}
$('#listen').onclick=$('#ambience').onclick=toggleSound;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound()});

// Thin luminous filaments share one evolving surface. Draw only when visible.
const wave=$('#wave'),viz=$('#spectrum');
let xAim=.7,xNow=.7,yAim=0,yNow=0,live=true,deskVisible=false;
hero.addEventListener('pointermove',e=>{xAim=e.clientX/innerWidth;yAim=e.clientY/innerHeight-.5},{passive:true});
hero.addEventListener('pointerleave',()=>yAim=0);
function resizeCanvas(c){
  const scale=Math.min(devicePixelRatio,1.7);
  c.width=Math.floor(c.clientWidth*scale);c.height=Math.floor(c.clientHeight*scale);
  c.getContext('2d').setTransform(scale,0,0,scale,0,0);
}
const sin=Math.sin,cos=Math.cos;
function spectrum(t){
  const w=viz.clientWidth,h=viz.clientHeight,c=viz.getContext('2d');
  c.clearRect(0,0,w,h);
  const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#aa94ff');g.addColorStop(.55,'#f596e9');g.addColorStop(1,'#ffb088');c.fillStyle=g;
  const count=Math.floor(w/6);
  for(let i=0;i<count;i++){
    const u=i/count,r=t*speed.value/100;
    const len=3+h*.57*(.28+.72*Math.abs(sin(i*12.341)))*((music.value/100)*Math.abs(sin(14*u+r*3))+(voice.value/100)*Math.abs(cos(u*23+r*5)));
    c.beginPath();c.roundRect(i*6,(h-len)/2,3,len,2);c.fill();
  }
}
function paint(t){
  const w=wave.clientWidth,h=wave.clientHeight,c=wave.getContext('2d'),mobile=w<=740;
  c.clearRect(0,0,w,h);
  xNow+=(xAim-xNow)*.045;yNow+=(yAim-yNow)*.045;
  const g=c.createLinearGradient(0,0,w,0);
  ['#7451ff','#a483ff','#a78aff','#d6aeff','#fd92ee','#ff659e','#ffbd8b'].forEach((col,i)=>g.addColorStop(i/6,col));
  c.strokeStyle=g;c.fillStyle=g;c.globalCompositeOperation='lighter';
  const height=Math.min(w*.17,h*.21)*(mobile?.63:1);
  const base=mobile?Math.min(h*.43,document.querySelector('.intro .tag').offsetTop-62):h*.851;
  function point(u,r){
    const a=height*(.18+.82*u);

    return base+a*(.23*sin(u*10+t*.48)+.22*cos(u*6.4-t*.36)-.36*u+.15*yNow*Math.exp(-(((u-xNow)*7)**2))+
    (.26+.36*u)*sin(u*9-r*1.8+t*.36+sin(r*2+t*.34)*.5)*(.5+.5*cos(u*7.5+r+t*.31))+.16*r*sin(13*u-t*.5))+ (mode?4*sin(t*5+u*13):0);
  }
  const lines=mobile?28:46;
  for(let j=0;j<lines;j++){
    const r=(j/(lines-1)-.5)*2;
    c.globalAlpha=.065+.24*(1-Math.abs(r))**4;c.lineWidth=j%7?.85:1.5;
    c.beginPath();for(let x=0;x<w+9;x+=8)c.lineTo(x,point(x/w,r));c.stroke();
  }
  for(let j=0;j<(mobile?430:1200);j++){
    const u=(j*.61803399+t*.009)%1;
    const y=point(u,sin(j*2.43))+height*.47*sin(j*74.43+t*.52)*sin(j*3.81);
    c.globalAlpha=.35+.26*sin(t*1.9+j);const size=j%17===0?2:1;
    c.fillRect(w*u,y,size,size);
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
function fit(){resizeCanvas(wave);resizeCanvas(viz);paint(0);spectrum(0)}
fit();settings();
new ResizeObserver(fit).observe(hero);new ResizeObserver(fit).observe(viz);
new IntersectionObserver(es=>{for(const e of es){live=e.isIntersecting}}).observe(hero);
new IntersectionObserver(es=>deskVisible=es[0].isIntersecting).observe(viz);
let lastFrame=0;
function draw(ms){
  if(!reduce.matches&&ms-lastFrame>32){
    if(live)paint(ms/1000);if(deskVisible&&mode)spectrum(ms/1000);
    lastFrame=ms;
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
if(!reduce.matches){
  const enter=new IntersectionObserver(items=>items.forEach(e=>{
    if(!e.isIntersecting)return;
    if(e.target.matches('.phones')){
      for(const img of e.target.children){
        const back=img.classList.contains('back');
        img.animate([{transform:'translateX('+(back?35:-35)+'%) rotate(0) scale(.8)',opacity:.25},{transform:getComputedStyle(img).transform,opacity:1}],{duration:1100,easing:'cubic-bezier(.15,.75,.22,1)'});
      }
    }else e.target.animate([{transform:'translateY(36px)',opacity:.25},{transform:'translateY(0)',opacity:1}],{duration:840,easing:'cubic-bezier(.15,.75,.22,1)'});
    enter.unobserve(e.target);
  }),{threshold:.1});
  all('.phones,.copy,.section-title,.group,figure,.desk,.extras article,.outro h2').forEach(el=>enter.observe(el));
}