// A carved, hollow body in millimetres. The two sides share one outline.
import {mesh, unit, add, mul, sub, mix} from './geometry.mjs';
import {addFittings} from './fittings.mjs';
const {sin,cos,PI,sqrt,max,min}=Math;
function curve(points,steps=16){
 const out=[points[0]];
 for(const [x1,y1,x2,y2,x3,y3] of points.slice(1)){
   const [x0,y0]=out.at(-1);
   for(let k=1;k<=steps;k++){
     const t=k/steps,s=1-t;
     out.push([x0*s**3+3*x1*t*s*s+3*x2*t*t*s+x3*t**3,y0*s**3+3*y1*t*s*s+3*y2*t*t*s+y3*t**3]);
   }
 }
 return out;
}
const outline=curve([[0,-160],
 [62,-160,103.5,-132,103.5,-86],[103.5,-57,83,-45,86,-29],
 [70,-28,54,-20,54,11],[54,41,58,63,76,67],
 [69,83,84,104,84,126],[84,166,54,196,0,196]],32);
// Half width of the ribs at a transverse section.
function width(y){
 if(y<=-160||y>=196)return 0;
 let a=0,b=outline.length-1;
 while(b-a>1){const k=(a+b)>>1;if(outline[k][1]<y)a=k;else b=k}
 const [x,l]=outline[a],[z,h]=outline[b];
 return x+(z-x)*(y-l)/(h-l);
}
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
export function arch(x,y){
 const w=width(y),d=max(0,w-Math.abs(x));
 const oval=max(0,1-((y-14)/178)**2);
 const cross=max(0,1-(x/(71+.26*w))**2);
 return 3.45+14.7*oval**1.53*cross**1.5*smooth(d/42)-.9*Math.exp(-(((d-6)/3.7)**2));
}
// A single continuous edge, including the two eyes, wings and the nicks.
const ff=curve([[25.5,30],
 [21,30,19.8,36,24,37.5],[28.5,39,32,35,32,29],
 [32,20,31,12,32,4],[32,2,34,1.2,36,1],
 [34,0,32,-.3,32,-1.4],[32,-13,31,-25,39,-31],
 [43,-35,46,-32,46,-29],[45,-31,40,-31,39.5,-27],
 [39,-22,46,-21,48,-26],[50,-32,46,-38,40,-38],
 [33,-38,29,-31,28,-20],[27.5,-15,27.5,-7,27.8,-3],
 [27.8,-2,25.5,-1.2,23,-.8],[25.5,-.2,28,0,28,.7],
 [28,13,32,25,29.8,32],[29,35,27.5,36,26.6,36],
 [28.5,34.5,28,30,25.5,30]],8).map(([x,y])=>[x-y*.098,y]);
const cuts=ff.slice(1).map((p,i)=>[ff[i],p]);
const levels=[...new Set([...outline,...ff].map(p=>p[1]))].sort((a,b)=>a-b);
function vertex(s,x,y,back=false){
 const z=arch(x,y);
 return [s*x,y,back?-31-z:z];
}
function normal([x,y],back){
 const h=.2;
 return unit([arch(x-h,y)-arch(x+h,y),arch(x,y-h)-arch(x,y+h),back?-2*h:2*h]);
}
function soundbox(g){
 const {face,tube}=g;
 for(const s of [-1,1]){
   function span(y0,y1,x0,x1,x2,x3,steps,back){
     const row=(x,y)=>{const p=vertex(s,x,y,back);return [p,normal(p,back)]};
     let a=row(x0,y0),b=row(x1,y1);
     for(let i=1;i<=steps;i++){
       const c=row(x1+(x3-x1)*i/steps,y1),d=row(x0+(x2-x0)*i/steps,y0);
       face(a[0],b[0],c[0],d[0],back?0xc06a28:0xf3ae50,back?2:1,[a[1],b[1],c[1],d[1]]);
       a=d;b=c;
     }
   }
   const point=([x,y],z)=>[x*s,y,z];
   const inset=([x,y],r)=>[x*r,15+(y-15)*r];
   for(let j=1;j<outline.length;j++){
     const a=outline[j-1],b=outline[j];
     const u=inset(a,.974),v=inset(b,.974);
     // Straight, flamed maple ribs, and a darker inner wall.
     face(point(u,0),point(v,0),point(v,-31),point(u,-31),0xbb642a,2);
     for(const z of [0,-31]){
       const sign=z===0?1:-1;
       face(point(u,z),point(v,z),point(b,z),point(a,z),0xc07632,2);
       face(point(a,z),point(b,z),point(b,z+3.45*sign),point(a,z+3.45*sign),0xc47229,2);
       tube(point(a,z+sign*1.9),point(b,z+sign*1.9),1.78,0xd98732,1.78,2,8);
       // Inlaid ebony, maple, ebony. Offset along the outline normal.
       const line=(i,r)=>{
         const [x,y]=outline[i],prev=outline[max(0,i-1)],next=outline[min(i+1,outline.length-1)];
         const d=unit([prev[1]-next[1],next[0]-prev[0]]);
         const u=(i===0||i===outline.length-1)?0:x+r*d[0],v=y+r*d[1];
         return vertex(s,u,v,z<0);
       };
       for(const r of [2.9,3.93]){
         const p=line(j-1,r),q=line(j,r);
         p[2]+=.04*sign;q[2]+=.04*sign;
         tube(p,q,.265,0x572911,.265,0,5);
       }
     }
     span(a[1],b[1],0,0,a[0],b[0],26,true);
   }
   for(let i=1;i<levels.length;i++){
     const lo=levels[i-1],hi=levels[i],y=(lo+hi)/2;
     if(hi-lo<1e-7)continue;
     const cross=[];
     if(y>-40&&y<40)for(const [[x,a],[w,b]] of cuts){
       if((a>y)===(b>y))continue;
       const at=h=>x+(w-x)*(h-a)/(b-a);
       cross.push([at(lo),at(hi)]);
     }
     cross.sort(([a,b],[c,d])=>(a+b)-(c+d));
     cross.unshift([0,0]);cross.push([width(lo),width(hi)]);
     for(let j=0;j<cross.length;j+=2){
       const [a,b]=cross[j],[c,d]=cross[j+1];
       span(lo,hi,a,b,c,d,max(1,Math.ceil(max(c-a,d-b)/3.25)),false);
     }
   }
   for(const [a,b] of cuts){
     const u=vertex(s,...a),v=vertex(s,...b);
     face(u,v,add(v,[0,0,-3.1]),add(u,[0,0,-3.1]),0x955224,9);
   }
 }
 // Spruce bass bar and the sound post visible through the openings.
 g.tube([18,-4,-46],[18,-4,17.1],3,0xd3a565,3,9,14);
 for(let i=0;i<24;i++){
   const p=t=>[-17-t*5,t*255-109,arch(-17-t*5,t*255-109)-4];
   g.tube(p(i/24),p((i+1)/24),4.25,0xae7337,4.25,9,8);
 }
}

function stand({tube,orb}){
 const gold=0xd5ad65;
 tube([0,18,-455],[0,18,-102],4.7,gold,3.9,3,18);
 orb([0,18,-101],8,8,10,gold,3,18);
 for(const s of [-1,1])for(const k of [-1,1]){
   const start=[0,18,-100],end=[s*(k<0?65:52),k<0?-102:138,-32];
   end[2]=-31-arch(end[0],end[1])-6;
   const bend=add(end,[s*3,4*k,-36]);
   const at=t=>mix(mix(start,bend,t),mix(bend,end,t),t);
   for(let i=0;i<16;i++)tube(at(i/16),at((i+1)/16),2.45,gold,2.45,3,10);
   tube(end,add(end,[0,0,6.8]),6,0x401f22,7,5);
   tube(add(end,[0,0,-3]),end,4,gold,5.9,3);
 }
}
export function buildBody(){
 const g=mesh();
 soundbox(g);
 addFittings(g,arch);
 stand(g);
 return g.finish();
}
