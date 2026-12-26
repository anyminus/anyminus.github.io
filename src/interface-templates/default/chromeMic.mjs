// Coordinates in the 306 × 681 SVG viewBox, relative to the stand axis.
export function pose(level,seconds){
 const fraction=Math.min(1,Math.max(0,level));
 return {turn:fraction*2*Math.PI,lift:4*Math.sin(2*seconds),roll:0};
}

export function microphone(){
 const vertices=[],indices=[];
 // Revolve a profile. Rounded rectangular sections use superellipse normals.
 function lathe(profile,segments,material,origin=[0,0,0],axis='y',power=1){
  const offset=vertices.length/10;
  const warp=(n,p)=>Math.abs(n)<1e-10?0:Math.sign(n)*Math.abs(n)**p;
  profile.forEach(([h,r,s=r],j)=>{
   const a=profile[Math.max(j-1,0)],b=profile[Math.min(j+1,profile.length-1)];
   for(let i=0;i<segments;i++){
    const t=i*2*Math.PI/segments,c=Math.cos(t),d=Math.sin(t);
    const x=r*warp(c,power),z=s*warp(d,power);
    let nx=warp(c,2-power),nz=warp(d,2-power)*r/(s||1);
    const dy=b[0]-a[0],dr=b[1]-a[1];
    let ny=-dr;
    nx*=dy;nz*=dy;
    const length=Math.hypot(nx,ny,nz)||1;
    const orient=(u,v,w)=>axis==='x'?[v,-u,w]:axis==='z'?[u,-w,v]:[u,v,w];
    const p=orient(x,h,z).map((v,k)=>v+origin[k]);
    const n=orient(nx/length,ny/length,nz/length);
    if(material===7)p[1]+=9;
    if(material===0&&h< -220)p[1]+=9;
    vertices.push(...p,...n,x,h,z,material);
    if(j){
     const u=offset+j*segments+i,v=offset+j*segments+(i+1)%segments;
     // A collapsed end ring contributes just one triangle per sector.
     if(r)indices.push(u-segments,u,v);
     if(profile[j-1][1])indices.push(v,v-segments,u-segments);
    }
   }
  });
 }
 // Dimensions measured in the owner's front three-quarter reference, scaled to 640 units.
 lathe([[-312,0],[-312,130],[-309,133],[-282,133],[-279,134],[-276,132],[-274,124],[-273,119],[-242,30],[-242,0]],40,7);
 lathe([[-244,30],[-241,31],[-225,31],[-223,23],[-222,22],[-98,22],[-94,19],[-94,0]],20,0);
 // Circular side pivots share the yoke centreline.
 for(const side of [-1,1]){
  lathe([[-22,0],[-22,20],[-16,23],[16,23],[22,20],[22,0]],20,1,[side*125,108,0],'x');
 }
 // Continuous U-shaped band swept along two quarter circles.
 const start=vertices.length/10;
 const path=[];
 for(let i=0;i<=8;i++)path.push([-67-58*Math.cos(i*Math.PI/16),-34-58*Math.sin(i*Math.PI/16),i*Math.PI/16]);
 path.unshift([-125,108,0]);
 path.push(...path.slice().reverse().map(([x,y,a])=>[-x,y,Math.PI-a]));
 path.forEach(([cx,cy,a],j)=>{
  for(let i=0;i<10;i++){
   const angle=i*Math.PI/5,c=Math.cos(angle),s=Math.sin(angle);
   const nx=-c*Math.cos(a),ny=-c*Math.sin(a);
   vertices.push(cx+9*nx,cy+9*ny,14*s,nx,ny,s,c,cy,s,5);
   if(j){
    const u=start+10*j+i,w=start+10*j+(i+1)%10;
    indices.push(u-10,u,w,w,w-10,u-10);
   }
  }
 });
 lathe([[-189,0,0],[-189,32,12],[-185,60,42],[-175,81,63],[-160,95,74],[-140,103,81],[-112,106,84],
  [112,106,84],[140,103,81],[160,95,74],[175,81,63],[185,60,42],[189,32,12],[189,0,0]],28,3,[0,130,0],'y',.49);
 // Recessed mesh behind the pierced outer shell.
 lathe([[-182,0,0],[-175,61,40],[-147,90,68],[-105,99,77],
  [105,99,77],[147,90,68],[175,61,40],[182,0,0]],16,4,[0,130,0],'y',.5);
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
// The grille is cut into the chrome shading, avoiding separate meshes per slot.
const vertex=`
attribute vec3 position,normal,local;
attribute float part;
uniform mediump vec4 motion;
varying mediump vec3 N,P,L;
varying mediump float M;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 orient(vec3 v){
 v.xz=rot(-.62-motion.x)*v.xz;
 v.yz=rot(.058)*v.yz;
 return v;
}
void main(){
 vec3 p=position,n=normal;
 if(part==3.||part==4.){
  p.yz=rot(-.21)*(p.yz-vec2(108.,0.))+vec2(108.,0.);
  n.yz=rot(-.21)*n.yz;
 }
 P=p;N=orient(n);L=local;M=part;
 p=orient(p);
 float w=1.-p.z/2100.;
 gl_Position=vec4(p.x/153.,(p.y+motion.y*w)/340.5,-p.z/512.,w);
}`;
const fragment=`
precision mediump float;
uniform mediump vec4 motion;
varying mediump vec3 N,P,L;
varying mediump float M;
float band(float x,float width){return 1.-smoothstep(width-.8,width+.8,abs(x));}
float shade(float x,float y,float z,float X,float Y,float Z,float px,float py,float part,float turn){
 float side=abs(x);
 float wave=.021*sin(turn);
 float s=X+.12*Y+wave;
 float metal=1.;
 float rim=0.;
 if(part==4.){
  float u=abs(x)>98. ? z : x;
  float v=y+sign(y)*.75*(84.-abs(z))*smoothstep(100.,155.,abs(y));
  float mx=mod(u+3.4*floor(v/5.89),6.8)-3.4;
  float my=mod(v,5.89)-2.945;
  float cell=length(vec2(mx,my));
  return .025+.32*smoothstep(2.05,3.2,cell)*(.75+.25*Z);
 }
 if(part==3.){
  if(Z<0.)return .065;
  // Seven gently arched slots, a narrow bridge, six slots over each shoulder.
  float arch=y+.00042*side*side+4.;
  float row=mod(arch+15.,30.)-15.;
  float ends=max(side-85.,0.);
  float grille=max(length(vec2(ends,row))-10.,abs(arch)-100.);
  float bend=smoothstep(116.,188.,abs(y));
  float across=side*(1.+.15*bend);
  float rib=abs(mod(across,24.)-12.);
  float tip=max(131.-abs(y),0.);
  float vents=max(length(vec2(rib,tip))-8.15,across-72.);
  float sx=max(abs(z)-12.,0.);
  float sy=mod(y+8.,29.)-14.5;
  float sideSlot=max(length(vec2(sx,sy))-7.,abs(y-64.5)-37.);
  float cut=min(min(grille,vents),sideSlot);
  if(cut<0.){
   if(grille<0.&&side<2.8)return .64+.26*X;
   if(Z<.32)return .09+.17*smoothstep(.03,.32,Z);
   return -1.;
  }
  float bevel=1.-smoothstep(0.,3.2,cut);
  rim=.38*band(cut-1.6,.85)+.12*band(side-98.,1.4);
  metal=1.-.72*band(cut,.65);
  s=.54*X+.0045*px+.12*Y+wave+.17*bevel;
  if(abs(arch)<103.&&side<96.)s+=.07*sin(row*.24);
 }else if(part==7.){
  s=px/134.+wave;
  if(y> -273.)s=px/max(29.,-2.7*(py+222.));
  rim=.48*band(y+278.,1.)+.38*band(y+273.,1.);
  if(y< -307.)metal=.075;
 }else if(part==0.){
  s=px/(y< -223. ? 31. : 22.)+wave;
  rim=.32*band(y+224.,1.1)+.26*band(y+242.,1.);
 }else if(part==1.){
  float radius=length(vec2(x,z));
  metal=1.-.72*band(radius-19.,1.2);
  if(abs(y)>20.)s=.53*x/22.+.28*z/22.;
 }
 float light=.18+.17*abs(s)+.05*Y;
 light+=.75*exp(-19.*(s+.47)*(s+.47))+.59*exp(-36.*(s-.61)*(s-.61));
 light+=.65*exp(-160.*(s-.23)*(s-.23))+.3*exp(-140.*(s+.88)*(s+.88));
 light+=.34*smoothstep(.53,1.,Y)+.18*(1.-abs(Z));
 if(part==7.&&y> -273.)light=.31+.55*exp(-16.*(s+.51)*(s+.51))+.39*exp(-35.*(s-.48)*(s-.48))+.18*abs(s);
 if(part==3.)light*=1.-.2*smoothstep(95.,103.,side);
 return light*metal+rim;
}
uniform vec2 viewport;
void main(){
 vec3 n=normalize(N);
 vec2 screen=(gl_FragCoord.xy/viewport-.5)*vec2(306.,681.);
 float light=shade(L.x,L.y,L.z,n.x,n.y,n.z,screen.x,screen.y-motion.y,floor(M+.5),motion.x);
 if(light<0.)discard;
 float d=P.y+.04*P.z-mix(-355.,355.,motion.w);
 float v=clamp(light*(1.-.74*smoothstep(-2.,2.,d))+.87*exp(-.39*abs(d)),0.,1.);
 vec3 color=mix(vec3(.63,.74,.91),vec3(1.),smoothstep(.247,1.,v))*v;
 gl_FragColor=vec4(color,1.);
}`;

export function mountMic(canvas,progress){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
 if(!gl)return;
 const program=gl.createProgram();
 function shader(type,source){
  const s=gl.createShader(type);
  gl.shaderSource(s,source);
  gl.compileShader(s);
  gl.attachShader(program,s);
  gl.deleteShader(s);
 }
 shader(gl.VERTEX_SHADER,vertex);
 shader(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  gl.deleteProgram(program);
  return;
 }
 gl.useProgram(program);
 const {vertices,indices}=microphone();
 function upload(target,data){
  const buffer=gl.createBuffer();
  gl.bindBuffer(target,buffer);
  gl.bufferData(target,data,gl.STATIC_DRAW);
  return buffer;
 }
 const points=upload(gl.ARRAY_BUFFER,vertices),faces=upload(gl.ELEMENT_ARRAY_BUFFER,indices);
 ['position','normal','local','part'].forEach((name,i)=>{
  const loc=gl.getAttribLocation(program,name);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,i===3?1:3,gl.FLOAT,false,40,i*12);
 });
 gl.enable(gl.DEPTH_TEST);
 const motion=gl.getUniformLocation(program,'motion');
 function resize(){
  const scale=Math.min(2,devicePixelRatio,720/Math.max(1,canvas.clientHeight));
  canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));
  canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.uniform2f(gl.getUniformLocation(program,'viewport'),canvas.width,canvas.height);
 }
 const observer=new ResizeObserver(resize);
 observer.observe(canvas);
 resize();
 let frame=0,last=-100;
 function draw(now){
  frame=requestAnimationFrame(draw);
  if(now-last<32)return;
  last=now;
  const level=progress.current;
  // Stay on the same geometry when progress starts and ends.
  if(reduced.matches){
   delete canvas.dataset.ready;
   return;
  }
  const {turn,lift,roll}=pose(level,now/1000);
  gl.uniform4f(motion,turn,lift,roll,level);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  if(!canvas.dataset.ready)canvas.dataset.ready='true';
 }
 draw(performance.now());
 return ()=>{
  cancelAnimationFrame(frame);
  observer.disconnect();
  gl.deleteBuffer(points);
  gl.deleteBuffer(faces);
  gl.deleteProgram(program);
 };
}
