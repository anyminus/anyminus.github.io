import carol from './carol.js'
import notes from './phrases.js'
import * as T from './three.module.min.js'
export function show({scene,r,hall,beams,box,mats,red,gold,cam}){
const V=T.Vector3,low=false
if(!r.soft){
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.18
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
const env=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType})
const studio=new T.Scene()
studio.background=new T.Color(0x29121b)
for(let s of [-1,1])for(let i=0;i<5;i++){
let card=new T.Mesh(new T.PlaneGeometry(.85,5),new T.MeshBasicMaterial({color:new T.Color(5,2.4,.95)}))
card.position.set(s*6,2,4*i-8);card.lookAt(0,0,0);studio.add(card)}
new T.CubeCamera(.1,50,env).update(r,studio)
scene.environment=env.texture;scene.environmentIntensity=.58
}
scene.traverse(o=>{if(o.isHemisphereLight)o.intensity=.42;if(o.isDirectionalLight)o.intensity=.32})
const velvet=new T.PlaneGeometry(18,7.3,800,22),pos=velvet.attributes.position
for(let i=0;i<pos.count;i++){
let x=pos.getX(i),y=pos.getY(i),u=x*12.7+.23*Math.sin(y+2*x)+.07*y
pos.setZ(i,.16*Math.sin(u)+.037*Math.sin(2*u)+.025*Math.cos(x*3+y))}
velvet.computeVertexNormals()
const cloth=new T.MeshPhysicalMaterial({color:0x830621,roughness:.88,sheen:1,sheenColor:0xcc2541,sheenRoughness:.65})
if(!r.soft){let curtain=new T.Mesh(velvet,cloth);curtain.position.set(0,4.2,-5.62);hall.add(curtain)}
for(let s of [-1,1]){
box(hall,0x151219,s*4.85,.735,-.34,.57,.27,.54)
box(hall,0x060607,s*4.85,.75,-.058,.29,.105,.04)
let key=new T.SpotLight(0xffdfbe,s<0?129:68,14,.48,.68,2)
key.position.set(s*3.6,6.6,3.55);key.target.position.set(0,1.56,-.44)
key.castShadow=s<0||!low;key.shadow.mapSize.setScalar(low?1024:2048);key.shadow.normalBias=.018;key.shadow.bias=-.00015
scene.add(key,key.target)
let rim=new T.SpotLight(0xff984c,118,11,.59,.65,2)
rim.position.set(s*2.9,5.6,-4.55);rim.target.position.set(s*1.25,1,-1);scene.add(rim,rim.target)
}
hall.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.isMeshBasicMaterial;o.receiveShadow=true}})
for(let {o,j} of beams){
let spot=new T.SpotLight(0xffbd83,100,12,.177,.48,2)
spot.position.copy(o.position);scene.add(spot,spot.target);o.userData.spot=spot
o.material=new T.ShaderMaterial({transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
uniforms:{tint:{value:new T.Color()},level:{value:1},source:{value:o.position},axis:{value:new V()}},
vertexShader:'varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
fragmentShader:`varying vec3 world; uniform vec3 tint,source,axis;uniform float level;
void main(){
vec3 ray=normalize(world-cameraPosition);
float d=length(world-cameraPosition),stepLen=min(4.,d)/16.,sum=0.;
float mu=dot(axis,ray);
for(int i=0;i<16;i++){
vec3 p=world-ray*(float(i)+.5)*stepLen;
vec3 delta=p-source;
float h=dot(delta,axis);
float radius=max(.01,h*.18);
float mask=1.-smoothstep(.2,1.,length(delta-h*axis)/radius);
sum+=stepLen*mask*step(.0,h)*smoothstep(.58,.8,p.y)*exp(-.037*(h+d))/(1.+h*h);
}
gl_FragColor=vec4(tint*level*sum*(1.+mu*mu),1.);
#include <colorspace_fragment>
}`})
}
const puff=document.createElement('canvas');puff.width=puff.height=128
const ctx=puff.getContext('2d')
for(let i=0;i<90;i++){let a=i*2.4,d=Math.sqrt(i)*4,x=64+d*Math.cos(a),y=64+d*Math.sin(a),g=ctx.createRadialGradient(x,y,0,x,y,23);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)}
let map=new T.CanvasTexture(puff)
let clouds=Array.from({length:48},(_,i)=>{let o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));scene.add(o);return o})
let audio,fft,bins,url,burst=-20,start=0
const track=new Audio(),music=document.querySelector('#music'),file=document.querySelector('#track'),fog=document.querySelector('#fog')
fog.onclick=()=>{burst=performance.now()/1000}
const next=document.querySelector('#next'),caption=document.querySelector('#caption')
let holiday=true
const label=()=>url?'▶ Трек':holiday?'▶ Jingle Bells':'▶ Velours'
const program=()=>{track.src=holiday?'./jingle.mp3':'./velours.mp3';music.textContent=label()}
track.loop=true;track.preload='metadata';program()
next.onclick=async()=>{let playing=!track.paused;track.pause();if(url){URL.revokeObjectURL(url);url=null;document.querySelector('#local').textContent='Мой трек'}holiday=!holiday;program();if(playing){connect();await track.play()}}

function connect(){
if(!audio){audio=new AudioContext();fft=audio.createAnalyser();fft.fftSize=2048;fft.smoothingTimeConstant=.65;bins=new Uint8Array(fft.frequencyBinCount);audio.createMediaElementSource(track).connect(fft).connect(audio.destination)}
audio.resume()}
music.onclick=async()=>{if(track.paused){connect();await track.play()}else track.pause()}
document.querySelector('#local').onclick=()=>{if(url){track.pause();URL.revokeObjectURL(url);url=null;program();document.querySelector('#local').textContent='Мой трек'}else file.click()}
music.oncontextmenu=e=>{e.preventDefault();file.click()}
track.onplay=()=>music.textContent='Ⅱ Пауза'
track.onpause=()=>music.textContent=label()
track.onerror=()=>{if(url)URL.revokeObjectURL(url);url=null;music.textContent='Другой файл'}
file.onchange=async()=>{if(!file.files.length)return
connect();document.querySelector('#local').textContent='Вернуть шоу';if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file.files[0]);track.src=url;await track.play()}
return function update(t,tone){
let active=fft&&!track.paused,clock=active||track.currentTime>0?track.currentTime:t
let bass=.15+.22*Math.pow(Math.max(0,Math.cos(clock*Math.PI*3.2)),6),high=.27
if(active){fft.getByteFrequencyData(bins);let band=(a,b)=>{let total=0,n=0;for(let i=Math.ceil(a*2048/audio.sampleRate);i<=b*2048/audio.sampleRate;i++){total+=bins[i];n++}return total/(255*n)};bass=band(45,155)**2;high=band(2300,8500)}
for(let {o,flare,j,s} of beams){
let spot=o.userData.spot,u=o.material.uniforms
o.rotation.z=-s*(.28+(.22+.065*bass)*Math.sin(clock*.66+j));o.rotation.x=-.19+.23*Math.cos(clock*.61+j)
u.axis.value.set(0,-1,0).applyQuaternion(o.quaternion)
o.scale.y=6.12/(-u.axis.value.y*7.5)
spot.target.position.copy(o.position).addScaledVector(u.axis.value,6)
spot.color.set([['#ffb867','#fff0cd','#829fff'],['#ff3856','#ffa56e','#b62665'],['#80adff','#e1eaff','#885bff']][tone][j])
spot.intensity=60+165*bass+55*high
flare.material.color.copy(spot.color);u.tint.value.copy(spot.color);u.level.value=.42+bass*.67+high*.18
}
if(!start)start=t||.001;let age=Math.min((t-start+18)%20,t-burst)
fog.textContent=age<2?'Дым •':'Дым'
clouds.forEach((o,i)=>{let dt=age-Math.floor(i/2)*.079,s=i%2?1:-1
o.visible=dt>0&&dt<8;if(!o.visible)return
o.position.set(s*(4.85-3.1*(1-Math.exp(-dt*.52))+.27*Math.sin(i+dt)),.8+.16*dt+.15*Math.sin(i*3+dt),-.05+.44*Math.sin(i*4)+.14*dt)
o.scale.setScalar(.23+Math.sqrt(dt)*1.12);o.material.rotation=i+dt*.24*s;o.material.opacity=.145*Math.sin(Math.PI*Math.pow(dt/8,.58))*(1-dt/8)
o.material.color.set([0xffdbc3,0xff91ab,0x98caff][tone])
})
let open=0
if(active){if(url)open=Math.min(1,high*2);else for(let [a,d] of (holiday?carol:notes))if(clock>=a&&clock<a+d)open=Math.min(1,(clock-a)*15,(a+d-clock)*10)}
let line=''
if(holiday&&active&&!url){
const lines=['Jingle bells, jingle bells','Jingle all the way','Oh, what fun it is to ride','In a one-horse open sleigh!']
line=lines[Math.floor(clock/3.75)%4]
if(clock>=14.06&&clock<15)line='Hey!'
}
if(caption.textContent!==line)caption.textContent=line
let beat=clock*(holiday&&!url?128:96)/60
return {clouds,puff,bass,open,beat,active:!!active,harmony:url||clock>=(holiday?15:10)}
}}
