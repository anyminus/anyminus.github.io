import {decodeHand} from './skin.mjs?v=studio4';
import {leftPose,rightPose} from './pose.mjs?v=studio4';
import {mesh,add,mul,cross,mix,stringPoint} from './geometry.mjs';
import {buildBody} from './body.mjs?v=studio2';
import {createPerformer} from './performer.mjs?v=studio3';
import {vertex,fragment,shadowVertex,shadowFragment} from './materials.mjs?v=studio4';
import {bindGestures} from './gestures.mjs?v=studio2';
const {cos,sin,PI,min,max}=Math;

export const shots=['Сцена','Смычок на струне','Левая рука','Подставка','Завиток','Задняя дека','Сверху','Колодка'];
// Azimuth, elevation, camera distance, target y/z, visible width in mm, target x.
export const presets=[
 [-.75,.39,1450,54,52,853,0],
 [-.85,.43,490,22,37,263,0],
 [-2.25,.57,456,263,33,226,5],
 [.49,.168,379,0,33,133,0],
 [2.01,.27,446,388,3,201,0],
 [.98,-.55,1130,70,-36,744,0],
 [.079,1.54,1360,146,2,919,0],
 [-2.87,.23,485,36,101,226,231]
];
export function stringPath(state){
 const {playing,s,stop,force,phase}=state, end=328*(1-stop);
 const amp=playing?min(1.05,.42+.32*force):0;
 return (i,y)=>{
   const p=stringPoint(i,y);
   if(playing&&Math.abs(i-s)<.45){
     const x=y/end;
     if(stop>.001){
       const gap=1.05+(328-end)*.019;
       p[2]-=gap*max(0,y<=end?x:(328-y)/(328-end));
     }
     if(x>0&&x<1)p[0]+=amp*(state.modeShape
       ?state.modeShape(phase,x,state.contact/end,.06)
       :sin(PI*x)*sin(2*PI*phase)+.16*sin(2*PI*x)*sin(4*PI*phase));
   }
   return p;
 };
}
function strings(){
 // Fixed rings with a separate slot for the contact point under a finger.
 const n=7,segments=32,out=new Float32Array(4*segments*n*60);
 const ring=Array.from({length:n+1},(_,i)=>[cos(i*2*PI/n),sin(i*2*PI/n)]);
 return (state)=>{
   let k=0;
   for(let s=0;s<4;s++){
     const r=.68-s*.083;
     function write(p,j){
       const [x,z]=ring[j];
       out[k++]=p[0]+x*r;out[k++]=p[1];out[k++]=p[2]+z*r;
       out[k++]=x;out[k++]=.095*z;out[k++]=z;
       out[k++]=.81;out[k++]=.817;out[k++]=.863;out[k++]=10;
     }
     const end=328*(1-state.stop);
     let a=state.point(s,0);
     for(let t=1;t<=segments;t++){
       const y=state.stop>.001?(t===segments?328:end*t/(segments-1)):328*t/segments;
       const b=state.point(s,y);
       for(let j=0;j<n;j++){
         write(a,j);write(b,j);write(b,j+1);write(a,j);write(b,j+1);write(a,j+1);
       }
       a=b;
     }
   }
   return out;
 };
}
function shaderProgram(gl,vs,fs){
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 return program;
}
function stage(){
 const g=mesh();
 g.face([-4300,-4300,-320],[4300,-4300,-320],[4300,4300,-320],[-4300,4300,-320],0xffffff,14);
 return g.finish();
}

export function createScene(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
 if(!gl)throw Error('Браузер не поддерживает WebGL 2. Аудио доступно.');
 const program=shaderProgram(gl,vertex,fragment);
 const depthProgram=shaderProgram(gl,shadowVertex,shadowFragment);
 gl.enable(gl.DEPTH_TEST);
 const U=Object.fromEntries(['right','up','depth','target','scale','dist','offset','eye','shadowMap','shadows','varnish'].map(k=>[k,gl.getUniformLocation(program,k)]));
 function buffer(data){
   const vao=gl.createVertexArray(),vbo=gl.createBuffer();
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
   let length=0,capacity=0;
   for(let i=0;i<4;i++){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
   }
   function upload(a,fixed=false){
     gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
     if(a.length>capacity){
       gl.bufferData(gl.ARRAY_BUFFER,a,fixed?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);capacity=a.length;
     }else gl.bufferSubData(gl.ARRAY_BUFFER,0,a);
     length=a.length/10;
   }
   if(data)upload(data,true);
   return {upload,draw(){gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,length)}};
 }
 const body=buffer(buildBody()),performer=buffer(),wire=buffer(),floor=buffer(stage());
 const pose=createPerformer(),vibrate=strings();
 const hands=buffer();
 let skin,showSkin=false;
 const all=()=>{body.draw();wire.draw();performer.draw();if(showSkin)hands.draw()};
 fetch(new URL('./hand/right.glb',import.meta.url))
   .then(r=>{if(!r.ok)throw Error('hand');return r.arrayBuffer()})
   .then(data=>{skin=decodeHand(data);lastKey=null})
   .catch(()=>canvas.dispatchEvent(new Event('handerror')));
 const size=min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
 const tex=gl.createTexture(),fb=gl.createFramebuffer(),T=gl.TEXTURE_2D;
 gl.bindTexture(T,tex);
 gl.texStorage2D(T,1,gl.DEPTH_COMPONENT24,size,size);
 gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,k,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T,tex,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);

 let view=0,cam=presets[0].slice(),dest=cam.slice(),lastKey,dirty=true;
 let width,height,previous=0;
 const resize=()=>{
   width=canvas.clientWidth||1;height=canvas.clientHeight||1;
   const r=min(devicePixelRatio,2.25,Math.sqrt(2300000/(width*height)));
   canvas.width=Math.round(width*r);canvas.height=Math.round(height*r);dirty=true;
 };
 new ResizeObserver(resize).observe(canvas);resize();
 const camera={
   zoom:1,dx:0,dy:0,
   change(){dirty=true},
   rotate(x,y){dest[0]+=x;dest[1]=max(-1.56,min(1.56,dest[1]+y));dirty=true},
   reset(){jump(view)}
 };
 function jump(i){
   view=i;
   dest=presets[i].slice();
   cam[0]+=Math.round((dest[0]-cam[0])/(2*PI))*2*PI;
   camera.zoom=1;camera.dx=camera.dy=0;dirty=true;
 }
 bindGestures(canvas,camera);
 return {view:jump,render(state){
   const dt=Math.max(0,state.time-previous);
   previous=state.time;
   const key=[state.s,state.stop,state.stroke,state.playing,state.robot,state.human,state.contact,state.force,state.phase,state.varnish,state.tilt,state.modeShape!=null].join(',');
   const moving=key!==lastKey||pose.moving;
   if(view===7){
     const a=state.playing?-Math.atan(2.5*(state.s-1.5)/(11-.015*state.contact)):.114;
     dest[6]=(state.s-1.5)*(11-.015*state.contact)+cos(a)*(267+state.stroke);
     dest[4]=84+sin(a)*(267+state.stroke);
     dest[3]=state.contact-7;
   }
   if(view===2)dest[3]=Math.min(269,328*(1-state.stop)+8);
   if(cam.some((x,i)=>Math.abs(x-dest[i])>.001)){
     cam=mix(cam,dest,1-Math.exp(-min(.09,dt||.016)*(view===7?19:10)));dirty=true;
   }
   if(!moving&&!dirty)return;
   if(moving){
     lastKey=key;
     state.point=stringPath(state);
     showSkin=Boolean(skin&&state.robot&&state.human);
     state.skin=showSkin;
     performer.upload(pose(state,dt));
     if(showSkin){
       const h=pose.handPose;
       hands.upload(skin(rightPose(h.stroke,h.force).map(h.at),leftPose(h)));
     }
     wire.upload(vibrate(state));
     if(shadows){
       gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
       gl.useProgram(depthProgram);gl.viewport(0,0,size,size);
       gl.clear(gl.DEPTH_BUFFER_BIT);all();
       gl.bindFramebuffer(gl.FRAMEBUFFER,null);
     }
   }
   dirty=false;
   gl.useProgram(program);gl.viewport(0,0,canvas.width,canvas.height);
   const [a,b,d,y,z,span,x]=cam,right=[cos(a),sin(a),0],up=[-sin(a)*sin(b),cos(a)*sin(b),cos(b)];
   const depth=mul(cross(right,up),-1),target=[x,y,z],eye=add(target,mul(depth,-d));
   const portrait=width<=590&&height>420;
   const focal=d*min(width*(portrait&&view===0?1.26:1.02),height*1.52)/span*camera.zoom;
   const lift=portrait?72:height<390?-3:view===2?20:view===5?23:0;
   gl.uniform2f(U.scale,2*focal/width,2*focal/height);
   gl.uniform2f(U.offset,2*camera.dx/width,-2*(camera.dy+lift*camera.zoom)/height);
   for(const [name,v] of Object.entries({right,up,depth,target,eye}))gl.uniform3fv(U[name],v);
   gl.uniform1f(U.dist,d);gl.uniform1f(U.shadows,shadows?1:0);
   gl.uniform1f(U.varnish,state.varnish?1:0);gl.uniform1i(U.shadowMap,0);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   all();
   if(eye[2]>-319)floor.draw();
 }};
}
