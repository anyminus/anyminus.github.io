// Model coordinates in millimetres. Bridge y=0, strings run along +y.
const {sin,cos,PI,hypot}=Math, TAU=2*PI;
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,s)=>a.map(x=>s*x);
const sub=(a,b)=>add(a,mul(b,-1)), unit=a=>mul(a,1/(hypot(...a)||1));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const ebony=0x24212c, maple=0xce6322, gold=0xd7a359, silver=0xb0c4dc, joint=0x334154;
const vs=`#version 300 es
in vec3 p,N,C;
in float material;
out vec3 P,n,c;
out float m;
uniform vec3 right,up,depth,target;
uniform vec2 scale;
uniform float dist;
void main(){
 vec3 v=p-target;
 float z=dot(v,depth);
 gl_Position=vec4(scale*vec2(dot(v,right),dot(v,up)),.72*z,dist+z);
 P=p;n=N;c=C;m=material;
}`;
const fs=`#version 300 es
precision highp float;
in vec3 P,n,c;
in float m;
out vec4 frag;
uniform vec3 depth;
uniform float bowY;
void main(){
 vec3 N=normalize(n),V=-depth,L=normalize(vec3(-.35,-.52,.9));
 if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 float f=1.-max(dot(N,V),0.);
 vec3 col=c;
 float spec=.28;
 if(m>.5&&m<2.5){
   float u=P.x+.04*sin(P.y*.065);
   float grain=.03*sin(4.5*u)+.024*sin(7.1*u+.6*sin(1.52*u))+.035*sin(1.95*u);
   float flame=.075*sin(P.y*.57+.18*P.z+.8*sin(P.y*.3))+.12*cos(P.y*.31-.21*P.z);
   col*=1.+(m<1.5?grain:flame);
   if(m<1.5){
    float d=length(vec2(P.x*.009,(P.y-14.)*.0055));
    col*=vec3(1.,1.-.37*smoothstep(.68,1.,d),1.-.6*smoothstep(.53,1.,d));
    col*=1.-.35*(1.-smoothstep(12.,28.,abs(P.x-8.)))*smoothstep(33.,60.,P.y);
    col*=1.-.24*exp(-.003*pow(abs(P.y-bowY-16.),2.))-.28*exp(-.0009*(P.x-6.)*(P.x-6.))*step(P.y,-29.);
   }
   spec=.5;
 }
 if(m>2.5)spec=1.05;
 float k=.43+.68*max(dot(N,L),0.)+.19*max(dot(N,normalize(vec3(.6,.5,.4))),0.);
 col*=vec3(k,k*.98,k*.97);
 float a=pow(max(dot(R,L),0.),42.);
 float b=smoothstep(.88,.97,dot(R,normalize(vec3(.8,.4,.3))));
 float strip=smoothstep(.72,.79,R.z)*(1.-smoothstep(.9,.98,R.z));
 col+=spec*(vec3(1.,.85,.66)*a+vec3(.79,.86,1.)*(.54*b+.22*strip+.5*pow(f,3.)));
 frag=vec4(col,1.);
}`;

function mesh(){
 const data=[];
 function point(p,n,c,m){data.push(...p,...n,((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,m)}
 function face(a,b,c,d,color,mat=0,ns){
   const normal=unit(cross(sub(b,a),sub(d,a)));
   const pts=[a,b,c,d];
   for(const j of [0,1,2,0,2,3])point(pts[j],ns?ns[j]:normal,color,mat);
 }
 function tube(a,b,r,color,r2=r,mat=0,count=10){
   const axis=unit(sub(b,a)), i=unit(cross(axis,Math.abs(axis[2])<.8?[0,0,1]:[1,0,0])), j=cross(axis,i);
   const dir=t=>add(mul(i,cos(t)),mul(j,sin(t)));
   let u=i;
   for(let k=1;k<=count;k++){
     const v=dir(k*TAU/count);
     face(add(a,mul(u,r)),add(a,mul(v,r)),add(b,mul(v,r2)),add(b,mul(u,r2)),color,mat,[u,v,v,u]);
     u=v;
   }
 }
 function orb(p,rx,ry,rz,color,mat=0,steps=12){
   const dir=(i,j)=>[sin(i)*cos(j),sin(i)*sin(j),cos(i)];
   for(let i=0;i<steps/2;i++)for(let j=0;j<steps;j++){
     const n=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(([s,t])=>dir(TAU*s/steps,TAU*t/steps));
     face(...n.map(v=>add(p,v.map((x,k)=>x*[rx,ry,rz][k]))),color,mat,n);
   }
 }
 function block(p,w,l,h,color,mat=0){
   const v=Array.from({length:8},(_,i)=>add(p,[(i&1?.5:-.5)*w,(i&2?.5:-.5)*l,(i&4?.5:-.5)*h]));
   for(const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])face(...f.map(k=>v[k]),color,mat);
 }
 return {tube,orb,block,face,data};
}
const stringPoint=(s,y)=>[(s-1.5)*(11-.015*y),y,49-(s-1.5)**2*1.25-.095*y];
function body(){
 const {tube,orb,block,face,data}=mesh();
 // Cubic outlines form the lower bout, two corners, C-bout and shoulders.
 const edge=[[0,-160]];
 for(const [b,c,d] of [
   [[64,-160],[104,-134],[104,-83]],[[104,-52],[81,-43],[85,-25]],
   [[77,-30],[53,-24],[53,5]],[[50,49],[62,72],[75,69]],
   [[66,83],[84,102],[84,126]],[[84,171],[45,196],[0,196]]]){
   const a=edge.at(-1);
   for(let k=1;k<=24;k++){
     const t=k/24, u=1-t;
     edge.push(a.map((x,i)=>x*u**3+3*b[i]*t*u*u+3*c[i]*t*t*u+d[i]*t**3));
   }
 }
 const arch=(x,y)=>16*Math.max(0,1-(x/99)**2-((y-10)/181)**2)**1.6+2;
 for(const side of [-1,1]){
   for(let i=1;i<edge.length;i++){
     const [u,v]=edge[i-1], [w,y]=edge[i];
     const p=(x,y,r,z)=>[x*side*r,(y-15)*r+15,z];
     face(p(u,v,.976,0),p(w,y,.976,0),p(w,y,.976,-31),p(u,v,.976,-31),0xb14c19,2);
     for(const z of [0,-31]){
       const back=z<0;
       tube(p(u,v,1,z),p(w,y,1,z),2.2,0xe8903d,2.2,0,6);
       const plate=(x,y,t)=>{
         const [a,b]=p(x,y,t,0);
         return [a,b,back?-31-arch(a,b):arch(a,b)];
       };
       const normal=([x,y])=>unit([(arch(x-1,y)-arch(x+1,y))/2,(arch(x,y-1)-arch(x,y+1))/2,back?-1:1]);
       for(let j=0;j<13;j++){
         const t=j/13,r=(j+1)/13;
         const vertices=[plate(u,v,t),plate(w,y,t),plate(w,y,r),plate(u,v,r)];
         face(...vertices,back?0xa44d19:0xf29c40,back?2:1,vertices.map(normal));
       }
       for(const r of [.943,.956])tube(plate(u,v,r),plate(w,y,r),.56,0x532914,.56,0,4);
     }
   }
   let prev;
   for(let j=0;j<=32;j++){
     const t=j/32,x=side*(36-13*t+6*sin(TAU*t)),y=-42+79*t+6*sin(TAU*t);
     const pos=[x,y,arch(x,y)+.3];
     if(prev)tube(prev,pos,1.15+1.15*sin(PI*t),0x3b190e);
     if(j===0||j===32)orb(pos,4.8,4.8,1.7,0x321307);
     if(j===16)tube(add(pos,[-5,0,0]),add(pos,[5,1,0]),1,0x4a1e0e);
     prev=pos;
   }
   tube([side*13,0,16],[side*11,0,39],3.8,0xe4ac61,5);
   block([side*13,0,18],12,5,3,0xefcb83);
   tube([side*12,0,24],[0,0,37],2.7,0xefcb83);
 }
 block([0,0,41],39,5,10,0xf7ce88);
 for(const x of [-8,0,8])orb([x,-2.6,40],2.6,.4,2.7,0x744421);
 tube([-19,0,45],[0,0,47],2,0xffda98);tube([0,0,47],[19,0,45],2,0xffda98);
 tube([0,170,-4],[0,334,9],17,0xb25620,12,2,22);
 for(let i=0;i<18;i++){
   const p=(j,y)=>{const u=j/9-1;return [u*(22-.032*y),y,42-y*.081-5*u*u]};
   const a=p(i,57),b=p(i+1,57),c=p(i+1,329),d=p(i,329),down=p=>add(p,[0,0,-6]);
   face(a,b,c,d,ebony);face(a,b,down(b),down(a),ebony);face(down(a),down(b),down(c),down(d),ebony);
   for(const [s,t] of [[a,d],[b,c]])if(Math.abs(s[0])>20)face(s,t,down(t),down(s),ebony);
 }
 tube([-12,328,16],[12,328,16],2,ebony);
 // Peg box, scroll and tailpiece.
 tube([0,327,8],[0,400,-9],12,maple,15,2,16);
 orb([0,412,-4],19,23,23,maple,2,24);
 for(const s of [-1,1])for(const r of [17,12,6])orb([s*(22-r*.25),412,-4],5,r,r,r===12?0x773514:maple,0,16);
 tube([0,-163,1],[0,-56,34],6,ebony,16,0,20);
 tube([-15,-55,34],[15,-55,34],3,ebony);
 tube([0,-158,-25],[0,-157,7],3,ebony);
 orb([0,-166,-18],8,8,8,ebony);
 for(let i=0;i<4;i++){
   const y=340+16*i,s=i%2===0?1:-1,z=8-5*i;
   tube([-s*15,y,z],[s*34,y,z],3.5,ebony);
   orb([s*38,y,z],10,6,11,ebony);orb([s*31,y,z],2,5,5,gold,3);
   const a=stringPoint(i,328), b=stringPoint(i,0),end=[(i-1.5)*8,-55,37];
   tube(a,[s*4,y,z+4],.55,silver);tube(a,b,.76-i*.075,silver,.76-i*.075,3,6);
   tube(b,end,.68,silver);orb(end,2,2,2,gold,3);
 }
 tube([0,-10,-270],[0,-10,-56],3.8,gold,3.8,3);
 for(let i=-1;i<=1;i+=2)tube([0,-10,-56],[0,i*98,-37],3.8,gold,3.8,3);
 return data;
}

function moving({s,stop,stroke,playing,robot,contact,spread}){
 const {tube,orb,block,data}=mesh(), h=stringPoint(s,contact);
 const angle=-(s-1.5)*.202;
 const at=(u,z=0)=>add(h,[cos(angle)*(u+stroke)-sin(angle)*z,0,sin(angle)*(u+stroke)+cos(angle)*z+(playing?1.2:9)]);
 for(let j=-2;j<=2;j++)tube(add(at(-330),[0,j*1.45,0]),add(at(322),[0,j*1.45,0]),.84,0xffe5bb,.84,0,5);
 for(let i=-10;i<10;i++){
   const p=j=>at(j*33,11+7*(j/10)**2);
   tube(p(i),p(i+1),3+i*.12,i>6?ebony:0xa4481b,3+(i+1)*.12);
 }
 tube(at(-330),at(-323,18),3,0xbd6828,6);
 tube(at(260,6),at(323,6),6,ebony);tube(at(258,7),at(268,7),7,silver);
 tube(at(318,8),at(318,18),7,ebony);tube(at(322,18),at(344,18),5,silver);
 orb(at(295,6),2,7,2,0xffe5c2);
 if(!robot)return data;
 const link=(a,b,r)=>{
   tube(a,b,r,silver,r*.85,3,8);
   orb(a,r*1.3,r*1.3,r*1.3,joint,3,8);
   orb(a,r*.84,r*1.4,r*.84,0x68bed5,3,8);
 };
 const wrist=(a,b)=>{
   tube(a,b,12,joint,20,3);
   for(let j=0;j<10;j++){
     const off=[12*cos(j*.628),12*sin(j*.628),0];
     tube(add(a,off),add(b,mul(off,1.85)),1.8,j%3?silver:0x61bcd9,2.3,3,6);
   }
   orb(a,19,19,19,joint,3);
 };
 const base=at(285,77);
 wrist(base,add(base,[-78,42,118]));
 link(base,at(282,43),12);
 for(let i=0;i<4;i++){
   const x=250+i*18,a=at(x,45),b=add(at(x,25),[0,-12,0]);
   link(at(282,43),a,6);link(a,b,4);link(b,add(at(x,9),[0,-6,0]),3.4);
 }
 const y=328-328*stop, palm=[42,y-14,-12];
 wrist(palm,add(palm,[-32,18,-165]));
 for(let j=0;j<4;j++){
   const finger=playing&&stop>0&&j===1;
   const p=stringPoint(s,y+(1-j)*17);
   p[2]+=finger?4:17+spread;
   const k=[45,p[1],p[2]+12],l=[20,p[1],p[2]+24];
   link(palm,k,5.4);link(k,l,4.3);link(l,p,3.6);orb(p,4,4,5,0xe8ddc3);
 }
 return data;
}

export const shots=['Сцена','Смычок на струне','Левая рука','Подставка','Завиток','Задняя дека','Сверху'];
const presets=[[.71,.35,1070,100,29],[.11,.31,550,25,32],[-.96,.34,405,255,28],[.38,.32,335,0,38],[.91,.28,296,382,5],[.46,-.95,800,50,-15],[0,1.54,1040,100,0]];
export function createScene(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
 if(!gl)throw Error('Браузер не поддерживает WebGL 2. Аудио доступно.');
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const uniforms=Object.fromEntries(['right','up','depth','target','scale','dist','bowY'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const staticBuffer=gl.createBuffer(),dynamicBuffer=gl.createBuffer(),data=new Float32Array(body());
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 function draw(buf,len){
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   ['p','N','C','material'].forEach((k,i)=>{
     const a=gl.getAttribLocation(program,k);
     gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12);
   });
   gl.drawArrays(gl.TRIANGLES,0,len/10);
 }
 let cam=presets[0].slice(),dest=cam.slice(),pointer,lastShape,lastKey,dirty=true;
 let width,height;
 const resize=()=>{width=canvas.clientWidth;height=canvas.clientHeight;const r=Math.min(devicePixelRatio,1.75);
   canvas.width=width*r;canvas.height=height*r;gl.viewport(0,0,canvas.width,canvas.height);dirty=true};
 new ResizeObserver(resize).observe(canvas);resize();
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer=[e.clientX,e.clientY,...dest]};
 canvas.onpointermove=e=>{if(pointer){dest[0]=pointer[2]+(e.clientX-pointer[0])*.008;dest[1]=Math.max(-1.56,Math.min(1.56,pointer[3]+(e.clientY-pointer[1])*.008))}};
 canvas.onpointerup=canvas.onpointercancel=()=>pointer=null;
 canvas.onwheel=e=>{e.preventDefault();dest[2]=Math.min(2100,Math.max(300,dest[2]*Math.exp(e.deltaY*.001)))};
 return {view(i){dest=presets[i].slice()},render(state){
   const key=JSON.stringify(state);
   if(cam.some((x,i)=>Math.abs(x-dest[i])>.0005)){cam=mix(cam,dest,.14);dirty=true}
   if(key===lastKey&&!dirty)return;
   dirty=false;
   const [a,b,d,y,z]=cam, right=[cos(a),sin(a),0], up=[-sin(a)*sin(b),cos(a)*sin(b),cos(b)];
   const depth=mul(cross(right,up),-1);
   const focal=Math.min(width*1.06,height*1.55);
   gl.uniform2f(uniforms.scale,2*focal/width,2*focal/height);
   for(const [name,v] of Object.entries({right,up,depth,target:[0,y,z]}))gl.uniform3fv(uniforms[name],v);
   gl.uniform1f(uniforms.dist,d);gl.uniform1f(uniforms.bowY,state.contact);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   draw(staticBuffer,data.length);
   if(key!==lastKey){
     lastKey=key;
     const shape=new Float32Array(moving(state));lastShape=shape.length;
     gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,shape,gl.DYNAMIC_DRAW);
   }
   draw(dynamicBuffer,lastShape);
 }};
}
