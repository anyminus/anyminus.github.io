import {show} from './show.js'
import * as T from './three.module.min.js'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.045,90),pi=Math.PI,{sin,cos}=Math,V=T.Vector3
let r
try{r=new T.WebGLRenderer({antialias:true})}catch(e){r=software()}
document.body.prepend(r.domElement)
scene.background=new T.Color(0x170815);scene.fog=new T.FogExp2(0x240815,.032)
const gold=0xdc9348,red=0x980521,black=0x141020,white=0xffecd0,shine='#ffbc63',cream='#fff2bf',mats={},geos={},actors=[],beams=[],lights=[]
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x,y,z){return put(p,new T.Group(),x,y,z)}
const hall=group(scene,0,0,0)
function mesh(p,g,c,x,y,z,w,h,d){let m=mats[c]??=typeof c=='string'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,metalness:c==gold?.87:.04,roughness:c==gold?.23:c==black?.34:.69});let o=put(p,new T.Mesh(g,m),x,y,z);o.scale.set(w,h,d);return o}
const B=new T.BoxGeometry(),S=new T.SphereGeometry(1,16,12)
function box(p,c,x,y,z,w,h,d){return mesh(p,B,c,x,y,z,w,h,d)}
function ball(p,c,x,y,z,w,h=w,d=w){return mesh(p,S,c,x,y,z,w,h,d)}
function cyl(p,c,x,y,z,a,h,b=a,n=24){let k=b/a+':'+n;return mesh(p,geos[k]??=new T.CylinderGeometry(1,b/a,1,n),c,x,y,z,a,h,a)}
function rod(p,c,a,b,w){let v=new V(...a),u=new V(...b),o=cyl(p,c,...v.clone().lerp(u,.5).toArray(),w,v.distanceTo(u),w,10);o.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize());return o}
function lamp(p,x,y,z,c,power,range){return put(p,new T.PointLight(c,power,range,2),x,y,z)}
function texture(w,h,fn){let a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'));let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;return t}
let aura=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);['#fff','#ffffff77','#ffffff25','#ffffff00'].forEach((s,i)=>g.addColorStop([0,.07,.32,1][i],s));c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(p,x,y,z,size,col=shine){let o=put(p,new T.Sprite(new T.SpriteMaterial({map:aura,color:col,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);o.scale.setScalar(size);return o}
scene.add(new T.HemisphereLight(0xffd4d9,0x814060,1.1))
put(scene,new T.DirectionalLight(0xffdcc0,1.35),3,6,5)
box(hall,0x21101b,0,-.12,4,20,.24,26);box(hall,black,0,8,4,20,.2,26)
box(hall,0x48051a,0,.005,8,3,.01,16)
for(let s of [-1,1]){
box(hall,gold,s*1.42,.015,8,.024,.01,16)
box(hall,0x330f21,s*9,4,4,.2,8,26)
for(let z=-6;z<=16;z+=3){
box(hall,gold,s*8.83,3,z,.2,6,.14)
for(let k=-1;k<=1;k++)cyl(hall,shine,s*8.6,3.2,z+k*.16,.045,1.6-Math.abs(k)*.65)
glow(hall,s*8.45,3.2,z,2)
for(let j=0;j<3;j++)box(hall,j==1?shine:gold,s*(8.5-j*.24),6.5+j*.28,z,.18,.12,3)
}}
box(hall,black,0,4,-6.6,20,8,.3)
for(let i=-65;i<=65;i++)cyl(hall,i%2?0x850318:0xb50926,i*.14,4,-6+.1*cos(i),.156,8,.21,12)
for(let i=0;i<3;i++){let z=-2.6+i*.32;box(hall,black,0,.45-i*.18,z,14-i*.75,.3,6.8);box(hall,shine,0,.55-i*.18,z+3.41,14-i*.75,.032,.03)}
for(let j=0;j<4;j++){
let a=4.2+j*.25
put(hall,new T.Mesh(new T.TorusGeometry(a,.044,8,100,pi),mats[j%2?shine:gold]),0,2,-5.42)
for(let s of [-1,1])cyl(hall,gold,s*a,1,-5.42,.042,2)
}
for(let i=0;i<55;i++){let a=pi*i/54;ball(hall,cream,5.17*cos(a),2+5.17*sin(a),-5.34,.057)}
function screen(x,y,z,w,h,txt,sub){
let map=texture(1024,512,c=>{let g=c.createRadialGradient(512,256,0,512,256,530);g.addColorStop(0,'#76132d');g.addColorStop(1,'#120514');c.fillStyle=g;c.fillRect(0,0,1024,512);c.fillStyle='#ffdc98';for(let i=0;i<450;i++)c.fillRect(Math.random()*1024,Math.random()*512,2,2);c.textAlign='center';c.font='148px Georgia';c.shadowColor='#ff713c';c.shadowBlur=25;c.fillText(txt,512,283,950);c.font='32px Arial';c.fillText(sub,512,368);c.fillText('✦',512,115)})
box(hall,gold,x,y,z,w+.09,h+.09,.12);put(hall,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map})),x,y,z+.065)}
screen(0,3.86,-5.25,6.25,2.93,'VELOURS','L I V E    •    K A R A O K E')
for(let s of [-1,1]){
screen(s*6.37,3.95,-4.7,2.9,1.65,'♪  01','A N Y M I N U S')
for(let j=0;j<2;j++){box(hall,black,s*5.98,1.29+j*1.4,-.55,.94,1.37,.84)
for(let k of [-.29,.29]){cyl(hall,0x453748,s*5.98,1.29+j*1.4+k,-.11,.265,.05).rotation.x=pi/2;ball(hall,black,s*5.98,1.29+j*1.4+k,-.075,.21,.21,.06)}}
box(hall,black,s*1.8,.82,.35,.96,.45,.65).rotation.x=-.38
for(let j=0;j<3;j++){
let x=s*(2+j*1.9),y=6.7,z=-1.8
cyl(hall,black,x,y+.2,z,.24,.43);ball(hall,cream,x,y,z,.18);let flare=glow(hall,x,y-.14,z,2)
let g=new T.CylinderGeometry(.08,1.45,7.5,32,1,true);g.translate(0,-3.75,0)
let o=put(scene,new T.Mesh(g,new T.MeshBasicMaterial({color:shine,transparent:true,opacity:.055,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})),x,y,z);beams.push({o,flare,s,j})
}
lights.push(lamp(scene,s*3,3,-2,0xff3159,14,7))
}
lamp(scene,0,4,1,0xffcc8b,26,7)
for(let z of [4,10,15])for(let s of [-1,1]){
let x=s*4.9
for(let j=0;j<3;j++){let a=1.45-j*.38,y=6.65-j*.42
cyl(hall,gold,x,y,z,a,.12,a,60)
for(let k=0;k<54;k++){let t=2*pi*k/54;cyl(hall,k%3?shine:cream,x+a*cos(t),y-.25,z+a*sin(t),.026,.42+.17*cos(t*9),.037,6)}}
glow(hall,x,6,z,4);lamp(scene,x,4,z,0xff8844,18,7)}
function person(x,y,z,angle,c,f,role){
let p=group(hall,x,y,z);p.rotation.y=angle
let sit=role=='guest'||role=='drums',mic=role=='sing',wait=role=='wait',skin=[0xe4a07b,0xab6041,0xffbc94][actors.length%3],hair=[0x1b0d12,0x491b16,0xcd8741,0x150d13][actors.length%4]
let q=group(p,0,sit?.53:.91,0)
actors.push({q,p,wait,z})
for(let s of [-1,1]){
let a=[s*.107,sit?.44:.47,sit?.38:.04]
if(!f||sit){rod(p,f?skin:black,[s*.1,sit?.53:.9,0],a,.089);rod(p,f?skin:black,a,[s*.12,.08,a[2]-.03],.065);ball(p,black,s*.12,.058,a[2]+.05,.075,.055,.14)}
}
if(f&&!sit){cyl(p,c,0,.54,0,.176,.98,.34);cyl(p,gold,0,.07,0,.34,.018)}
cyl(q,c,0,.254,0,f?.19:.244,.53,.16);ball(q,c,0,.465,0,f?.218:.263,.104,.148)
cyl(q,gold,0,.04,0,.17,.035)
cyl(q,skin,0,.59,0,.073,.2)
ball(q,skin,0,.78,.025,.148,.195,.155)
ball(q,hair,0,.863,-.02,.165,.146,.177)
if(f){ball(q,hair,0,.68,-.109,.184,.278,.123);ball(q,hair,.034,1,-.08,.106);ball(q,0x890627,0,.716,.173,.038,.019,.011)}
else {box(q,white,0,.422,.19,.11,.194,.02);box(q,black,0,.51,.21,.118,.046,.03)}
for(let s of [-1,1]){
ball(q,black,s*.06,.791,.17,.014,.009,.009)
if(f)ball(q,shine,s*.153,.693,.04,.018,.05,.018)
let a=[s*.29,.19,.14],b=[s*.27,.01,.36]
if(mic&&s==1)b=[.053,.64,.313]
if(mic&&s==-1)b=[-.53,.4,.32]
if(wait&&s==1)b=[.42,.44,.37]
if(sit)b=[s*.17,.29,.49]
if(role=='guitar')b=s==1?[.48,.41,.31]:[-.17,.12,.32]
rod(q,f?skin:c,[s*.19,.48,0],a,.065);rod(q,f?skin:c,a,b,.049);ball(q,skin,...b,.064)
if(role=='drums')rod(q,white,b,[s*.37,.47,.75],.012)
}
if(mic){rod(q,black,[.08,.57,.38],[0,.713,.225],.028);ball(q,gold,0,.713,.225,.057)}
if(wait){cyl(q,gold,.42,.52,.37,.267,.024);for(let i of [-1,1])glass(q,.42+i*.09,.54,.37)}
if(role=='guitar'){
ball(q,red,-.19,.12,.245,.245,.244,.065);ball(q,red,.04,.185,.245,.176,.183,.062);rod(q,gold,[0,.18,.25],[.79,.56,.25],.055);ball(q,black,-.12,.17,.31,.088,.088,.01)}
}
function glass(p,x,y,z){cyl(p,gold,x,y+.08,z,.009,.16);cyl(p,cream,x,y+.175,z,.047,.11,.024);cyl(p,red,x,y+.18,z,.046,.068,.037)}
person(0,.6,-.21,0,0xde102a,true,'sing')
for(let x of [-2.25,-3.28])person(x,.6,-1.58,.25,gold,true,'sing')
person(3.9,.6,-1.85,-.36,black,false,'guitar')
person(1.52,.6,-3.75,0,black,false,'drums')
for(let s of [-1,1]){
let x=1.52+s*.74
cyl(hall,gold,x,1.26,-3,.018,1.32);cyl(hall,gold,x,1.93,-3,.12,.059,.37)
cyl(hall,red,1.52+s*.35,1.46,-2.78,.27,.36);cyl(hall,white,1.52+s*.35,1.65,-2.78,.28,.027)
}
cyl(hall,black,1.52,1.04,-2.59,.45,.6).rotation.x=pi/2
cyl(hall,gold,1.52,1.04,-2.28,.427,.018).rotation.x=pi/2
function table(x,z){
let p=group(hall,x,0,z)
cyl(p,gold,0,.38,0,.085,.76,.19);cyl(p,gold,0,.05,0,.39,.08)
cyl(p,gold,0,.765,0,.862,.078);cyl(p,0x281626,0,.82,0,.86,.06)
cyl(p,gold,0,1,0,.024,.33);cyl(p,cream,0,1.21,0,.107,.2,.177);glow(p,0,1.23,0,1.45)
for(let i=0;i<3;i++){
let a=(i-1)*1.23-x*.047,u=sin(a),v=cos(a)
glass(p,.55*u,.86,.55*v);cyl(p,white,.697*u,.86,.697*v,.127,.014)
let seat=group(p,u*1.15,0,v*1.15);seat.rotation.y=a
cyl(seat,gold,0,.12,0,.365,.21);cyl(seat,red,0,.33,0,.41,.28)
for(let j=-4;j<=4;j++)cyl(seat,red,.35*sin(j*.32),.59,.35*cos(j*.32),.083,.76)
person(x+u*1.15,0,z+v*1.15,pi+a*.83,[0x115056,black,0x801a42,gold,0x382143][actors.length%5],actors.length%2==0,'guest')
}}
for(let s of [-1,1]){
for(let z of [3.35,7.2,11.1,14.7]){table(s*3.18,z);table(s*7,z-.5)}
person(s*5.1,0,7,s>0?pi:0,white,false,'wait')
}
box(hall,0x411421,0,4,16.7,18,8,.3)
for(let i=-16;i<=16;i++)box(hall,i%4?gold:shine,i*.52,3.9,16.47,.039,6,.06)
for(let z of [2,6,10,14])for(let x=-8;x<=8;x+=2)ball(hall,cream,x,7.84,z,.051)
function batch(p){
let buckets={}
for(let o of p.children.slice())if(o.isMesh&&o.geometry!=B&&o.geometry!=S&&o.geometry.type!='CylinderGeometry')continue;else if(o.isMesh){
let k=o.geometry.id+'-'+o.material.id;(buckets[k]??=[]).push(o)}
for(let a of Object.values(buckets))if(a.length>1){let m=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);a.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix);p.remove(o)});p.add(m)}
}
let moving=new Set(actors.flatMap(a=>[a.q,a.p]))
hall.updateMatrixWorld(true)
let all=[]
hall.traverse(o=>{if(o.isMesh)all.push(o)})
for(let o of all){let p=o.parent;while(p!=hall&&!moving.has(p))p=p.parent;if(p!=o.parent)p.attach(o)}
const updateShow=show({scene,r,hall,beams,box,mats,red,gold,cam})
let fx
batch(hall)
let mode=0,dx=0,dy=0,zoom=1,drag,tone=0
let buttons=document.querySelectorAll('nav button')
buttons.forEach((b,i)=>b.onclick=()=>{mode=i;dx=dy=0;zoom=1;buttons.forEach(e=>e.classList.toggle('on',b==e))})
light.onclick=()=>{tone=(tone+1)%3;light.textContent=['☼ Свет','☼ Рубин','☼ Сапфир'][tone];lights.forEach(l=>l.color.set([0xff3159,0xff0022,0x416aff][tone]))}
save.onclick=async()=>{save.disabled=true;try{let {GLTFExporter}=await import('./export.js');let data=await new GLTFExporter().parseAsync(hall,{binary:true});let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download='Velours.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch(e){tip.textContent='Ошибка экспорта';console.error(e)}finally{save.disabled=false}}
const el=r.domElement
el.onpointerdown=e=>{drag=e;el.setPointerCapture(e.pointerId)}
el.onpointermove=e=>{if(drag){dx+=(drag.clientX-e.clientX)*.004;dy=T.MathUtils.clamp(dy+(e.clientY-drag.clientY)*.003,-.68,.68);drag=e}}
el.onpointerup=el.onpointercancel=()=>drag=null
el.onwheel=e=>zoom=T.MathUtils.clamp(zoom-e.deltaY*.001,.8,2)
onresize=()=>{cam.aspect=innerWidth/innerHeight;r.setPixelRatio(Math.min(1.6,devicePixelRatio));r.setSize(innerWidth,innerHeight)}
onresize()
tip.textContent='Потяните, чтобы осмотреться'
setTimeout(()=>tip.textContent='',6500)
let target=new V(0,2,-1);cam.position.set(0,2.65,11)
function frame(ms){
let t=ms/1000
let [x,y,z,a,b,c]=[[0,2.65,11,0,2.37,-1],[.35,1.91,5,0,2.26,-1],[-6.2,2.03,5.3,-.5,2,-1],[.1,2.4,-1.8,0,1.9,7],[4.7*sin(t*.23),3.25+.83*cos(t*.23),8+3*cos(t*.23),0,2,-1]][mode]
cam.position.lerp(new V(x,y,z),.065);target.lerp(new V(a,b,c),.065);cam.lookAt(target);cam.rotateY(dx);cam.rotateX(dy)
cam.fov=Math.min(91,49/Math.min(1,cam.aspect**.68));cam.zoom=zoom;cam.updateProjectionMatrix()
actors.forEach(({q,p,wait,z},i)=>{q.rotation.z=.051*sin(3*t+i);q.rotation.x=.045*sin(t*4+i);if(wait){p.position.z=z+4.2*sin(t*.34+i);p.rotation.y=pi*(.5-.5*Math.tanh(9*cos(t*.34+i)))}})
fx=updateShow(t,tone)
r.render(scene,cam);if(!r.soft)requestAnimationFrame(frame)}
frame(0)
if(r.soft){let refresh=()=>{cam.position.copy(new V(...[[0,2.65,11],[.35,1.91,5],[-6.2,2.03,5.3],[.1,2.4,-1.8],[4,4,9]][mode]));target.set(0,2,mode==3?7:-1);frame(performance.now())};window.addEventListener('click',refresh);window.addEventListener('pointerup',refresh);window.addEventListener('resize',refresh);window.addEventListener('wheel',refresh);setInterval(()=>{if(mode==4){cam.position.set(4.7*sin(performance.now()*.00023),3.7,8+3*cos(performance.now()*.00023));}if(!document.hidden)frame(performance.now())},125)}
function software(){
let domElement=document.createElement('canvas'),ctx=domElement.getContext('2d'),w,h
return {domElement,soft:true,setPixelRatio(){},setSize(x,y){domElement.width=w=x;domElement.height=h=y},render(root,camera){
root.updateMatrixWorld();camera.updateMatrixWorld()
ctx.fillStyle='#1b0918';ctx.fillRect(0,0,w,h)
let vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),list=[],dots=[]
let v=new V(),m=new T.Matrix4(),mv=new T.Matrix4()
function draw(obj,matrix){
let g=obj.geometry,mat=obj.material
if(!mat.color)return
mv.multiplyMatrices(vp,matrix)
let e=mv.elements,Z=e[15]
if(Z< -10)return
let X=w*(1+e[12]/Z)/2,Y=h*(1-e[13]/Z)/2
if(obj.isSprite){if(Z>0)dots.push([X,Y,h*matrix.elements[0]/Z,mat.color.getStyle()]);return}
let pos=g.attributes.position,idx=g.index.array
if(g==S||g.type=='CylinderGeometry'){
if(Z<.05)return
let a=matrix.elements,rad=h*camera.projectionMatrix.elements[5]*.5/Z,R=rad*Math.hypot(a[0],a[1],a[2]),H=rad*Math.hypot(a[4],a[5],a[6])
if(X+R+H<0||X-R-H>w||Y+R+H<0||Y-R-H>h)return
let color=mat.color.getStyle()
if(g==S){list.push([Z,1,color,X,Y,R,H]);return}
let dx=e[4]*w/Z/4,dy=-e[5]*h/Z/4
list.push([Z,2,color,X,Y,R,dx,dy,Math.abs(e[7]/(Math.hypot(a[4],a[5],a[6])))])
return}
let pts=[]
for(let i=0;i<pos.count;i++){
v.fromBufferAttribute(pos,i);let depth=e[3]*v.x+e[7]*v.y+e[11]*v.z+Z;v.applyMatrix4(mv);pts.push([w*(1+v.x)/2,h*(1-v.y)/2,depth])}
if(mat.map&&Z>0){list.push([Z-.1,3,mat.map.image,...pts]);return}
for(let i=0;i<idx.length;i+=3){let a=pts[idx[i]],b=pts[idx[i+1]],c=pts[idx[i+2]];if(Math.min(a[2],b[2],c[2])<.02||(b[0]-a[0])*(c[1]-a[1])>(c[0]-a[0])*(b[1]-a[1]))continue
list.push([(a[2]+b[2]+c[2])/3,0,mat.color.getStyle(),a,b,c])}
}
hall.traverse(o=>{if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);draw(o,m.premultiply(o.matrixWorld))}}else if(o.isMesh||o.isSprite)draw(o,o.matrixWorld)})
for(let [z,k,col,x,y,a,b,d,f] of list.sort((a,b)=>b[0]-a[0])){
ctx.fillStyle=ctx.strokeStyle=col;ctx.beginPath()
if(k==0){ctx.moveTo(...x);ctx.lineTo(...y);ctx.lineTo(...a);ctx.closePath();ctx.lineWidth=1;ctx.stroke();ctx.fill()}
if(k==1){ctx.ellipse(x,y,a,b,0,0,7);ctx.fill()}
if(k==2){ctx.lineWidth=2*a;ctx.moveTo(x-b,y-d);ctx.lineTo(x+b,y+d);ctx.stroke();for(let s of [-1,1]){ctx.beginPath();ctx.ellipse(x+s*b,y+s*d,a,a*f,Math.atan2(d,b)+pi/2,0,7);ctx.fill()}}
if(k==3)ctx.drawImage(col,x[0],x[1],y[0]-x[0],a[1]-x[1])
}
ctx.globalCompositeOperation='lighter'
for(let [x,y,r,c] of dots){let g=ctx.createRadialGradient(x,y,0,x,y,r*.35);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.globalAlpha=.42;ctx.fillRect(x-r,y-r,2*r,2*r)}
if(mode!=3){ctx.globalAlpha=.07+.14*fx.bass;ctx.fillStyle=[shine,"#ff0055","#507aff"][tone];for(let {o} of beams){let point=new V().copy(o.position).project(camera),end=new V(0,-7,0).applyMatrix4(o.matrixWorld).project(camera);let X=(end.x+1)*w/2,Y=(1-end.y)*h/2;ctx.beginPath();ctx.moveTo((point.x+1)*w/2,(1-point.y)*h/2);ctx.lineTo(X-h*.11,Y);ctx.lineTo(X+h*.11,Y);ctx.fill()}}if(mode!==3)for(let o of fx.clouds){if(!o.visible)continue;let p=o.position.clone().project(camera),sz=o.scale.x*h/Math.max(1,camera.position.distanceTo(o.position));ctx.globalAlpha=o.material.opacity;ctx.drawImage(fx.puff,(1+p.x)*w/2-sz/2,(1-p.y)*h/2-sz/2,sz,sz)}
ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
}}
}
