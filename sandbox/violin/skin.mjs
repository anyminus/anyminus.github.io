// Adaptation of the WebXR generic right hand (Amazon, MIT, see hand/LICENSE.md).
// Source and licence are linked from the Data panel. Distances are millimetres.
import {add,sub,mul,mix,unit,cross,mesh} from './geometry.mjs';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length=a=>Math.hypot(...a);
const clamp=x=>Math.max(0,Math.min(1,x));
const tipIds=[4,9,14,19,24];

// Use an orthogonal frame at each joint to preserve the finger thickness
// under flexion. Handedness is set once for the whole skeleton.
function frames(joints,hand){
 const across=unit(sub(joints[21],joints[6]));
 const forward=unit(sub(mix(joints[11],joints[16],.5),joints[0]));
 const frame=(p,end,hint)=>{
   const d=sub(end,p),f=unit(d),n=mul(unit(cross(hint,f)),hand);
   return {p,f,n,w:mul(unit(cross(f,n)),hand),len:length(d)};
 };
 const axes=[frame(joints[0],mix(joints[11],joints[16],.5),across)];
 for(let i=1;i<25;i++){
   if(tipIds.includes(i)){axes.push({...axes[i-1],p:joints[i]});continue}
   let hint=across;
   if(i<4){
     // Opposing thumb, whose nail points away from the fingers.
     const away=mul(across,-1);
     hint=mul(cross(sub(joints[i+1],joints[i]),away),hand);
   }
   axes.push(frame(joints[i],joints[i+1],hint));
 }
 return axes;
}

// Decode just this vendored, uncompressed GLB. Weld the UV seams before
// smoothing the topology to keep creases continuous across the palm.
export function decodeHand(bytes){
 const h=new DataView(bytes),size=h.getUint32(12,true);
 if(h.getUint32(0,true)!==0x46546c67||h.getUint32(8,true)!==bytes.byteLength)throw Error('Повреждена модель кисти');
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
 function array(id){
   const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
   const Ctor={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType];
   return new Ctor(bytes,28+size+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC3:3,VEC4:4}[a.type]||1));
 }
 const base=frames(doc.skins[0].joints.map(i=>mul(doc.nodes[i].translation,1000)),1);
 const prim=doc.meshes[0].primitives[0],A=prim.attributes;
 const pos=array(A.POSITION),bones=array(A.JOINTS_0),weights=array(A.WEIGHTS_0);
 const ids=[],map=new Map(),points=[];
 for(let i=0;i<pos.length/3;i++){
   const p=mul(Array.from(pos.subarray(i*3,i*3+3)),1000),id=p.map(v=>v.toFixed(3)).join();
   if(!map.has(id)){
     const parts=[];
     let warmth=0,crease=0,primary=0,weight=0;
     for(let j=i*4;j<i*4+4;j++)if(weights[j]>.0001){
       const b=bones[j],a=base[b],r=sub(p,a.p),t=dot(r,a.f)/a.len,u=dot(r,a.w),v=dot(r,a.n);
       const w=weights[j];
       if(w>weight){weight=w;primary=b}
       parts.push({b,t,u,v,w});
       if(tipIds.includes(b+1)){
         warmth+=w*.98;
       }else if(b>4&&b%5!==0){
         warmth+=w*clamp(1.2-3*Math.abs(t-.07));
         crease+=w*Math.exp(-((t/.06)**2));
       }else if(b===1||b===2)warmth+=w*.35;
     }
     map.set(id,points.length);
     // Nail coordinates on the *rest* mesh stay attached as the fingers
     // curl. The fourth component limits the lacquer to the dorsal side.
     const tip=tipIds.find(id=>id>=primary),a=base[tip-1],r=sub(p,a.p);
     const x=dot(r,a.w)/(tip===4?6.2:tip===24?4.25:4.95);
     const y=(dot(r,a.f)/a.len-1.09)/.605;
     const dorsal=clamp((dot(r,a.n)-1.55)*.48);
     points.push({parts,colour:[x,y,warmth-.68*crease,17+.9*dorsal]});
   }
   ids.push(map.get(id));
 }
 const tri=Array.from(array(prim.indices),i=>ids[i]);
 const edge=new Map(),neighbours=points.map(()=>new Set()),midpoints=[];
 function midpoint(a,b,c){
   const k=Math.min(a,b)*points.length+Math.max(a,b);
   neighbours[a].add(b);neighbours[b].add(a);
   if(!edge.has(k)){
     edge.set(k,midpoints.length);
     midpoints.push([a,b,c,c]);
   }else midpoints[edge.get(k)][3]=c;
   return edge.get(k)+points.length;
 }
 const faces=[];
 for(let i=0;i<tri.length;i+=3){
   const a=tri[i],b=tri[i+1],c=tri[i+2],p=midpoint(a,b,c),q=midpoint(b,c,a),r=midpoint(c,a,b);
   faces.push(a,p,r,p,b,q,q,c,r,p,q,r);
 }
 const raw=new Float32Array(points.length*3);
 const xyz=new Float32Array((points.length+midpoints.length)*3);
 const normals=new Float32Array(xyz.length),colors=new Float32Array(xyz.length/3*4);
 const adj=neighbours.map(s=>Array.from(s));
 for(let i=0;i<points.length;i++)colors.set(points[i].colour,i*4);
 for(let i=0;i<midpoints.length;i++){
   const [p,q]=midpoints[i];colors.set(mix(points[p].colour,points[q].colour,.5),4*(points.length+i));
 }
 const stream=new Float32Array(faces.length*10);
 for(let i=0;i<faces.length;i++){
   stream.set(colors.subarray(faces[i]*4,faces[i]*4+4),i*10+6);
 }
 function deform(joints,hand,dst,offset){
   const axes=frames(joints,hand);
   for(let i=0;i<points.length;i++){
     const {parts}=points[i];
     let x=0,y=0,z=0;
     for(const {b,t,u,v,w} of parts){
       const a=axes[b],s=.883*w,l=w*(t>1?(t-1)*base[b].len*.84+a.len:t*a.len);
       x+=a.p[0]*w+a.f[0]*l+s*(a.w[0]*u+a.n[0]*v);
       y+=a.p[1]*w+a.f[1]*l+s*(a.w[1]*u+a.n[1]*v);
       z+=a.p[2]*w+a.f[2]*l+s*(a.w[2]*u+a.n[2]*v);
     }
     raw[i*3]=x;raw[i*3+1]=y;raw[i*3+2]=z;
   }
   // One Loop subdivision pass, then area-weighted normals of the bent skin.
   for(let i=0;i<points.length;i++){
     const adjacents=adj[i],k=adjacents.length,beta=k===3?.1875:.375/k;
     for(let j=0;j<3;j++){
       let x=0;
       for(const p of adjacents)x+=raw[p*3+j];
       xyz[i*3+j]=raw[i*3+j]*(1-k*beta)+beta*x;
     }
   }
   for(let i=0;i<midpoints.length;i++){
     const [a,b,c,d]=midpoints[i];
     for(let j=0;j<3;j++)xyz[raw.length+i*3+j]=.375*(raw[3*a+j]+raw[3*b+j])+.125*(raw[3*c+j]+raw[3*d+j]);
   }
   normals.fill(0);
   for(let i=0;i<faces.length;i+=3){
     const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2];
     const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2];
     const X=xyz[c]-xyz[a],Y=xyz[c+1]-xyz[a+1],Z=xyz[c+2]-xyz[a+2];
     for(let k=i;k<i+3;k++){
       const h=faces[k]*3;
       normals[h]+=hand*(y*Z-z*Y);normals[h+1]+=hand*(z*X-x*Z);normals[h+2]+=hand*(x*Y-y*X);
     }
   }
   for(let i=0;i<normals.length;i+=3){
     const r=1/(Math.hypot(normals[i],normals[i+1],normals[i+2])||1);
     normals[i]*=r;normals[i+1]*=r;normals[i+2]*=r;
   }
   for(let i=0;i<faces.length;i++){
     const k=faces[i]*3,o=i*10;
     for(let j=0;j<3;j++){stream[o+j]=xyz[k+j];stream[o+j+3]=normals[k+j]}
   }
   dst.set(stream,offset);
   return axes[0];
 }
 const cloth=sleeve();
 const step=stream.length+cloth.length,output=new Float32Array(step*2);
 return (right,left)=>{
   for(const h of [1,-1]){
     const joints=h===1?right:left,start=h===1?0:step,axis=deform(joints,h,output,start);
     const forearm=h===1?[.08,-.78,.64]:[.1,.14,-1];
     const f=unit(mix(mul(axis.f,-1),forearm,.78)),n=unit(cross(f,axis.w)),w=cross(n,f);
     const origin=add(axis.p,mul(axis.n,-4));
     for(let i=0;i<cloth.length;i+=10){
       const off=start+stream.length+i;
       for(let j=0;j<3;j++){
         output[off+j]=origin[j]+cloth[i]*w[j]+cloth[i+1]*n[j]+cloth[i+2]*f[j];
         output[off+3+j]=cloth[i+3]*w[j]+cloth[i+4]*n[j]+cloth[i+5]*f[j];
       }
       for(let j=6;j<10;j++)output[off+j]=cloth[i+j];
     }
   }
   return output;
 };
}

// Close the original wrist at a cotton cuff inside a dark concert jacket.
function sleeve(){
 const g=mesh(),cream=0xe7e4d9,black=0x1d202b;
 const profile=[[-8,20,0xd99874,15],[3,24,0xd99874,15],[4,31,cream,0],[6,32,cream,0],
   [22,31,cream,0],[22,37,black,16],[25,38,black,16],[30,37,0x252936,16],
   [64,39,black,16],[92,42,black,16],[124,43,black,16],[160,46,black,16],[203,48,black,16]];
 const point=([z,r],t)=>{
   const a=t*2*Math.PI/32;
   r*=1+(z>22?.018*Math.sin(6*a+z*.062)+.026*Math.cos(3*a-z*.034):0);
   return [r*Math.cos(a),r*.805*Math.sin(a),z];
 };
 for(let j=1;j<profile.length;j++)for(let i=0;i<32;i++){
   const p=profile[j-1],q=profile[j];
   const normal=t=>unit([Math.cos(t*Math.PI/16),1.24*Math.sin(t*Math.PI/16),(p[1]-q[1])/(q[0]-p[0]||.01)]);
   const a=normal(i),b=normal(i+1),k=g.data.length;
   g.face(point(p,i),point(p,i+1),point(q,i+1),point(q,i),q[2],q[3],[a,b,b,a]);
   if(q[3]===16)for(let u=k;u<g.data.length;u+=10)g.data[u+9]+=.99*clamp((g.data[u+2]-100)/103);
 }
 return g.finish();
}
