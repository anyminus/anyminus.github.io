'use strict';
const english=document.documentElement.lang==='en';
const text=(ru,en)=>english?en:ru;
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const hero=$('.hero'),header=$('header'),menu=$('#burger'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
function toggleMenu(on){
  header.classList.toggle('open',on);
  menu.setAttribute('aria-expanded',on);
}
menu.onclick=()=>toggleMenu(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){toggleMenu(false);menu.focus()}});

const pin=$('.pin'),story=$('.story'),device=$('.device'),short=matchMedia('(max-height:620px)');
const chapters=all('.chapters button'),screens=all('.shot'),pages=all('.page');
let chapter=0,aimX=.5,aimY=.5,px=.5,py=.5,storyX=0;
function selectScene(i){
  if(chapter===i)return;
  chapter=i;pin.dataset.step=i;
  pages.forEach((p,k)=>{
    p.inert=k!==i;
    chapters[k].setAttribute('aria-pressed',k===i);
    screens[k].setAttribute('aria-hidden',k!==i);
  });
}
function goTo(i){
  if(reduce.matches||short.matches){selectScene(i);return}
  window.scrollTo({top:story.offsetTop+(story.offsetHeight-pin.offsetHeight)*[.09,.5,.91][i],behavior:'smooth'});
}
chapters.forEach((b,i)=>b.onclick=()=>goTo(i));
let dirty=true,offset=0;
function updateScroll(){
  dirty=false;
  const y=scrollY,H=hero.offsetHeight;
  header.classList.toggle('solid',y>34);
  $('#progress').style.transform='scaleX('+y/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')';
  if(reduce.matches)return;
  if(y<=H+100) $('.portrait').style.transform='translate3d(0,'+y*.135+'px,0) scale('+(1+.125*y/H)+')';
  const p=Math.max(0,Math.min(1,(y-story.offsetTop)/Math.max(1,story.offsetHeight-pin.offsetHeight)));
  if(!short.matches){
    selectScene(Math.min(2,Math.floor(3*p)));
    storyX=p;
    offset=Math.max(0,Math.min(1,(story.offsetTop-y)/innerHeight));
  }
  const b=$('.group').getBoundingClientRect();
  if(b.top<innerHeight*1.1 && b.bottom>-100){
    const v=Math.max(0,Math.min(1,(innerHeight-b.top)/innerHeight));
    $('.group').style.clipPath='inset(0 '+(11*(1-v))+'% round '+(46*(1-v))+'px)';
    $('.group img').style.transform='scale('+(1.24-.24*v)+')';
  }
}
addEventListener('scroll',()=>dirty=true,{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aimX=e.clientX/innerWidth;aimY=e.clientY/innerHeight}},{passive:true});
document.addEventListener('pointerleave',()=>{aimX=aimY=.5});
const panels=all('#steps details'),switches=all('.switcher button'),deck=all('.deck-item');
let active=0,down=0,swiped=false;
function choose(i){
  active=i;
  panels.forEach((p,k)=>{
    p.open=k===i;
    deck[k].style.setProperty('--offset',((k-i+4)%3)-1);
    for(const btn of [switches[k],deck[k]])btn.setAttribute('aria-pressed',i===k);
  });
}
choose(0);
panels.forEach((p,i)=>{
  p.querySelector('summary').onclick=e=>{e.preventDefault();choose(i)};
  switches[i].onclick=()=>choose(i);
  deck[i].onclick=e=>{if(!swiped||!e.detail)choose(i)};
});
$('.deck').onpointerdown=e=>{down=e.clientX;swiped=false};
$('.deck').onpointerup=e=>{
  swiped=Math.abs(e.clientX-down)>30;
  if(swiped)choose((active+(e.clientX>down?2:1))%3)
};
const dialog=$('dialog'),film=$('dialog video');
for(const button of all('[data-lesson]'))button.onclick=()=>{
  stopSound();
  $('#demoTitle').textContent={'01':text('Микшер','Mixer'),'03':text('Создание караоке','Create karaoke'),'07':text('Запись видео','Record video'),'10':text('Сохранение клипа','Save video')}[button.dataset.lesson];
  $('#error').hidden=true;film.hidden=false;film.removeAttribute('style');
  dialog.showModal();film.src='/assets/media/'+(english?'live/en/'+(['01','03'].includes(button.dataset.lesson)?'player':'camera'):button.dataset.lesson)+'.mp4';film.load();
  film.play().catch(()=>{});
};
film.onerror=()=>{if(dialog.open&&film.hasAttribute('src')){film.style.display='none';$('#error').hidden=false}};
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
dialog.onclose=()=>{film.pause();film.removeAttribute('src');film.load()};

// A small original arrangement. All notes are scheduled from one musical clock.
const controls=all('.desk input'),[music,voice,pitch,speed]=controls;
let analyser,levels,ac,master,band,singer,clock,mode='',beat=0,next=0;
function settings(){
  controls.forEach((s,i)=>{
    const pct=(s.value-s.min)/(s.max-s.min)*100;
    s.style.setProperty('--v',pct+'%');
    const label=i===2?(s.value>0?'+':'')+s.value+' '+(english?(Math.abs(s.value)===1?'semitone':'semitones'):['полутонов','полутон','полутона','полутона','полутона','полутонов'][Math.abs(s.value)]):i===3?(s.value/100).toLocaleString(english?'en':'ru')+'×':s.value+'%';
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
  $('#ambience span:last-child').textContent=mode?text('Выключить звук','Sound off'):text('Включить звук','Sound on');
  $('#listen').setAttribute('aria-pressed',!!mode);
  $('#listen').setAttribute('aria-label',mode?text('Приостановить пример','Pause demo'):text('Включить пример','Play demo'));
}
function stopSound(){
  if(!mode)return;
  clearInterval(clock);mode='';const last=master;last.gain.setTargetAtTime(0,ac.currentTime,.022);
  setTimeout(()=>last.disconnect(),200);status();spectrum(0);
}
document.addEventListener('anyminus-live-sound',stopSound);
async function toggleSound(){
  document.dispatchEvent(new Event('anyminus-synth-sound'));
  if(mode){stopSound();return}
  try{
    ac??=new (window.AudioContext||window.webkitAudioContext)();
    await ac.resume();if(mode||dialog.open)return;
    mode='music';master=ac.createGain();master.gain.value=.64;analyser=ac.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.72;levels=new Uint8Array(analyser.frequencyBinCount);master.connect(analyser).connect(ac.destination);
    band=ac.createGain();singer=ac.createGain();band.connect(master);singer.connect(master);
    settings();status();beat=0;next=ac.currentTime+.03;tick();clock=setInterval(tick,42);
  }catch{stopSound();$('#ambience span:last-child').textContent=text('Звук недоступен','Sound unavailable');$('.transport small').textContent=text('Звук недоступен в этом браузере','Sound unavailable in this browser')}
}
$('#listen').onclick=$('#ambience').onclick=toggleSound;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound()});


const viz=$('#spectrum'), wave=$('#wave'), sphere=$('#sphere');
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
    const len=mode&&levels ? 3+(h-4)*levels[Math.floor(1+u*u*152)]/255 : 3+h*.57*(.28+.72*Math.abs(sin(i*12.341)))*((music.value/100)*Math.abs(sin(14*u+r*3))+(voice.value/100)*Math.abs(cos(u*23+r*5)));
    c.beginPath();c.roundRect(i*6,(h-len)/2,3,len,2);c.fill();
  }
}


// Two particle surfaces. GPU positions and colours derive from time, pointer and the live audio spectrum.
function particles(canvas,orb){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)return null;
  try{
    const vertex=`
precision highp float;
attribute vec3 seed;
uniform float time,power,aspect,dpr,voiceLevel,musicLevel,pitchLevel;
uniform vec2 pointer;
varying vec4 tint;
void main(){
 float u=seed.x,v=seed.y,r=seed.z,t=time;
 vec3 violet=vec3(.39,.2,1.),candy=vec3(1.,.11,.48),gold=vec3(1.,.47,.16);
 float a=6.2831853*u,b=v*3.1415926;
 vec2 pos;
 vec3 hue;
 float alpha,sz;
`+(orb?`
 float pulse=.14*power+.09*voiceLevel;
 float tube=.17+.065*sin(a*6.+t*1.5)+pulse*(.5+.5*cos(3.*a+t));
 float rad=.56+tube*cos(b)+.083*sin(3.*a+1.15*t)+.06*cos(4.*a+t*.4)+musicLevel*.026*sin(b*5.+t);
 vec3 p=vec3(rad*cos(a),rad*sin(a),tube*sin(b)+.23*cos(a*3.+t));
 float q=t*.29+pointer.x*.7;
 p.xy=mat2(cos(q),sin(q),-sin(q),cos(q))*p.xy;
 float tilt=.71+.24*sin(t*.4)+pitchLevel*.3;
 p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.yz;
 float depth=1.6/(1.65-p.z);
 pos=p.xy*depth*vec2(1./aspect,1.)*1.12;
 hue=mix(violet,candy,.5+.5*sin(a*2.+t*.41+b*.3));
 hue=mix(hue,gold,.5+.5*cos(a+b*.14-t*.38));
 alpha=(.12+r*.35)*depth;
 sz=(1.05+1.55*r)*dpr*depth;
`:`
 float x=u;
 float bend=exp(-19.*(x-pointer.x)*(x-pointer.x));
 float mid=-.31+.105*sin(x*9.+t*.66)+.45*x+.17*sin(x*12.-t*.72+1.3)*x;
 float twist=sin(x*8.6+t*.47+v*1.15);
 float spread=.17+.2*x+power*.18;
 float y=mid+spread*(twist*v+.46*sin(x*13.-t*.5+v*2.7))+.20*bend*(.5-pointer.y)+.08*sin(x*18.+t)*power;
 float dust=step(.93,r);
 y+=dust*sin(r*391.+t*.66+u*7.)*(r-.93)*9.;
 pos=vec2(2.*x-1.,y);
 hue=mix(violet,candy,smoothstep(.15,.76,x+.08*v));
 hue=mix(hue,gold,smoothstep(.59,1.,x+.09*v));
 hue+=vec3(.12,.08,.17)*(1.-abs(v));
 alpha=(.045+.145*pow(1.-abs(v),5.)+.16*dust)*(.48+r*.76);
 sz=dpr*(1.12+.6*r+dust*1.75);
`)+`
 gl_Position=vec4(pos,0.,1.);gl_PointSize=sz;
 tint=vec4(hue*alpha,alpha);
}`;
    const fragment=`precision mediump float;varying vec4 tint;
void main(){float a=1.-smoothstep(.10,.51,length(gl_PointCoord-.5));gl_FragColor=tint*a;}`;
    const program=gl.createProgram();
    function attach(type,src){
      const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc=Object.fromEntries(['time','pointer','power','aspect','dpr','voiceLevel','musicLevel','pitchLevel'].map(n=>[n,gl.getUniformLocation(program,n)]));
    const mobile=innerWidth<740,cols=orb?(mobile?410:640):(mobile?580:1500),rows=orb?82:54;
    const points=new Float32Array(cols*rows*3);
    for(let i=0,k=0;i<rows;i++)for(let j=0;j<cols;j++){
      points[k++]=(j+Math.random()*.42)/cols;points[k++]=(i+.08*Math.random())/rows*2-1;points[k++]=Math.random();
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'seed');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0);
    canvas.addEventListener('webglcontextrestored',()=>{if(orb)orbFX=particles(canvas,true);else ribbonFX=particles(canvas,false);fit()});
    return (t,power)=>{
      gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(loc.time,t);gl.uniform2f(loc.pointer,px,py);gl.uniform1f(loc.power,power);
      gl.uniform1f(loc.aspect,canvas.width/canvas.height);gl.uniform1f(loc.dpr,Math.min(devicePixelRatio,1.65));
      gl.uniform1f(loc.musicLevel,music.value/100);gl.uniform1f(loc.voiceLevel,voice.value/100);gl.uniform1f(loc.pitchLevel,pitch.value/5);
      gl.drawArrays(gl.POINTS,0,rows*cols);
    };
  }catch(err){console.warn('Graphics fallback',err.message);return null}
}
function fallback(canvas,orb){
  if(!canvas.getContext('2d')){
    const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;
  }
  const c=canvas.getContext('2d');
  return (t,bass)=>{
    const w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    const g=c.createLinearGradient(0,0,w,0);['#8564ff','#e282ff','#ff67aa','#ff9c67'].forEach((col,i)=>g.addColorStop(i/3,col));
    c.globalCompositeOperation='lighter';c.strokeStyle=g;c.fillStyle=g;
    for(let i=0;i<52;i++){
      const v=i/26-1;
      c.globalAlpha=.084+.22*(1-Math.abs(v))**5;c.beginPath();c.lineWidth=1.3;
      for(let j=0;j<=250;j++){
        const u=j/250,a=u*6.283;
        if(orb){
          const radius=Math.min(w,h)*(.33+.06*cos(v*3)+.07*sin(3*a+t+v)+bass*.04);
          c.lineTo(w*.5+radius*cos(a),h*.5+radius*sin(a)*.94+radius*.17*cos(3*a+v+t));
        }else{
          const y=h*(.62-.21*u+.061*sin(u*11+t)+(.07+u*.14+bass*.08)*(.66*v*sin(8*u+t*.4+v)+.42*cos(u*14.+t*.5+v*3))+.1*(py-.5)*cos(3*(px-u)));
          c.lineTo(u*w,y);
          if(!(j%8))c.fillRect(u*w,y+.17*h*sin(j*27+i*13+t*.4),1.6,1.6);
        }
      }
      c.stroke();
    }
  };
}
let ribbonFX=particles(wave,false)||fallback(wave,false);
let orbFX=particles(sphere,true)||fallback(sphere,true);
let visibleHero=true,visibleDevice=false,visibleDesk=false,last=0;
function fit(){
  const target=$('.intro .tag'),bottom=$('.lower').getBoundingClientRect().top;
  hero.style.setProperty('--hero-copy',(bottom-target.getBoundingClientRect().top-10)+'px');
  for(const canvas of [$('#wave'),$('#sphere')]){
    const dpr=Math.min(devicePixelRatio,1.65);
    canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);
  }
  resizeCanvas(viz);settings();ribbonFX(0,0);orbFX(0,0);updateScroll();
}
function render(ms){
  if(dirty)updateScroll();
  if(ms-last>31&&!document.hidden&&!reduce.matches){
    const t=ms*.001;last=ms;px+=(aimX-px)*.080;py+=(aimY-py)*.080;
    let bass=0;
    if(mode&&analyser){
      analyser.getByteFrequencyData(levels);
      bass=(levels[1]+levels[2]+levels[3]+levels[4])/1020;
    }
    if(visibleHero)ribbonFX(t,bass);
    if(visibleDesk){orbFX(t,bass);if(mode)spectrum(t)}
    if(visibleDevice&&!short.matches){
      const n=storyX,r=16*(n-.5),twist=sin(n*2*Math.PI);
      device.style.transform='translate3d('+(-6*twist-9*offset)+'%,'+(offset*35+1.2*sin(t*1.45))+'%,0) rotateY('+(r*2.4+twist*24+9*(px-.5)-55*offset)+'deg) rotateX('+(5-7*py)+'deg) rotateZ('+(-r-3*twist+17*offset)+'deg)';
      device.style.setProperty('--shine',(16+75*n+12*px)+'%');
    }
  }
  requestAnimationFrame(render);
}
fit();document.fonts.ready.then(fit);
const resize=new ResizeObserver(fit);
for(const el of [hero,viz,$('#sphere')])resize.observe(el);
const watch=new IntersectionObserver(items=>items.forEach(e=>{
  if(e.target===hero)visibleHero=e.isIntersecting;
  if(e.target===pin)visibleDevice=e.isIntersecting;
  if(e.target.id==='mix')visibleDesk=e.isIntersecting;
}));
for(const el of [hero,pin,$('#mix')])watch.observe(el);
requestAnimationFrame(render);
if(!reduce.matches){
 const enter=new IntersectionObserver(items=>items.forEach(e=>{
   if(!e.isIntersecting)return;
   e.target.animate([{transform:'translateY(38px)',opacity:.15},{transform:'none',opacity:1}],{duration:880,easing:'cubic-bezier(.15,.7,.2,1)'});
   enter.unobserve(e.target);
 }),{threshold:.12});
 all('.record .copy,.deck,.desk,#more details,.outro h2').forEach(el=>enter.observe(el));
}
