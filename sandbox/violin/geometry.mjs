// Model coordinates in millimetres. Bridge y=0, strings run along +y.
const {sin,cos,PI,hypot}=Math, TAU=2*PI;
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,s)=>a.map(x=>s*x);
const sub=(a,b)=>add(a,mul(b,-1)), unit=a=>mul(a,1/(hypot(...a)||1));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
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
     face(...n.map(v=>add(p,v.map((x,k)=>x*[rx,ry,rz][k]))),color,mat,n.map(([x,y,z])=>unit([x/rx,y/ry,z/rz])));
   }
 }
 function block(p,w,l,h,color,mat=0){
   const v=Array.from({length:8},(_,i)=>add(p,[(i&1?.5:-.5)*w,(i&2?.5:-.5)*l,(i&4?.5:-.5)*h]));
   for(const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])face(...f.map(k=>v[k]),color,mat);
 }
 return {tube,orb,block,face,data,finish:()=>new Float32Array(data)};
}
const stringPoint=(s,y)=>[(s-1.5)*(11-.015*y),y,49-(s-1.5)**2*1.25-.095*y];

export {mesh,add,sub,mul,unit,cross,mix,stringPoint};
