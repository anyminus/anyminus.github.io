// Bridge and fittings in mm. The speaking lengths are drawn by the player.
import {add,sub,unit,cross,mix,stringPoint} from './geometry.mjs';

const {cos,sin,PI}=Math, tau=2*PI;
const ebony=0x171516, ivory=0xf2d69b, brass=0xc59b55, steel=0xaebac7, maple=0xd3772b;
const silk=[0x884935,0x303b75,0x9a243d,0x278784];

// Parametric strips with smooth shading. Keep sharp creases between strips.
function patch({face},nu,nv,f,color,material){
  const row=j=>Array.from({length:nu+1},(_,i)=>{
    const u=i/nu,v=j/nv,h=.0001;
    const du=sub(f(u+h,v),f(u-h,v)),dv=sub(f(u,v+h),f(u,v-h));
    return [f(u,v),unit(cross(du,dv))];
  });
  let a=row(0);
  for(let j=1;j<=nv;j++){
    const b=row(j);
    for(let i=0;i<nu;i++){
      const l=a[i],r=a[i+1],s=b[i+1],t=b[i];
      face(l[0],r[0],s[0],t[0],color,material,[l[1],r[1],s[1],t[1]]);
    }
    a=b;
  }
}

// The outline and two cut-outs on each side are sawn all the way through.
// Triangulate between successive heights of the profile, parity alternating
// at every crossing, so a view along the strings can see through the bridge.
function bridge({face},arch){
  const borders=[],levels=new Set();
  const base=x=>arch(x,0)-.12;
  const crown=x=>stringPoint(x/11+1.5,0)[2]-.36;
  function path(points){
    const out=[points[0]];
    for(const p of points.slice(1)){
      const [x,z]=out.at(-1);
      if(p.length===2){out.push(p);continue}
      for(let j=1;j<=8;j++){
        const t=j/8,s=1-t;
        out.push([s*s*x+2*s*t*p[0]+t*t*p[2],s*s*z+2*s*t*p[1]+t*t*p[3]]);
      }
    }
    for(let j=1;j<out.length;j++){
      const a=out[j-1],b=out[j];
      levels.add(a[1]);levels.add(b[1]);
      borders.push([a,b]);
    }
  }
  path([[0,24.8],[11,24.8,11.8,20.8],[11.8,19.6],[9.1,19.4],[9.1,base(9.1)],
    [14,base(14)],[20.8,base(20.8)],[20.8,19.3],[16.8,19.6],[16.1,20.8],
    [15.9,22.2,17.4,24.6],[13.8,23.8,12.2,26],[9.8,29,14.1,30.3],
    [17.8,30.7,18.8,34.5],[16.8,34.7,16.6,36.1],[16.7,37.5,19.7,37.1],
    [20.8,41.5],[20.6,crown(20.6)],[10.3,crown(0),0,crown(0)]]);
  // Central heart and a pair of kidneys. The nib points back into the eye.
  path([[0,32.1],[2.2,35.8,5.8,37.9],[8.4,40.9,5.3,42.4],
    [2.4,43.6,1.55,40.2],[1.6,38.7,0,38.9]]);
  path([[5.2,31],[5.2,34,10.7,36.7],[14.9,38.2,15.8,35.2],[16.9,32.1,14.6,32],
    [10.9,31.8,12.4,34.4],[10.5,35.2,8.6,32],[7.6,30.7,7.5,27.9],[5.6,28.6,5.2,31]]);
  const heights=[...levels].sort((a,b)=>a-b);
  const thickness=z=>2.5-1.75*(z-16)/33;
  for(const side of [-1,1]){
    const at=([x,z],sign)=>[side*x,sign*thickness(z),z];
    for(const [a,b] of borders)face(at(a,-1),at(a,1),at(b,1),at(b,-1),0xc88a48,9);
    for(let j=1;j<heights.length;j++){
      const lo=heights[j-1],hi=heights[j],mid=(lo+hi)/2;
      const cuts=[];
      for(const [[x,z],[u,w]] of borders){
        if((z>mid)===(w>mid))continue;
        const cut=h=>[x+(u-x)*(h-z)/(w-z),h];
        cuts.push([cut(lo),cut(hi)]);
      }
      if(cuts.length%2)cuts.push([[0,lo],[0,hi]]);
      cuts.sort(([a,b],[c,d])=>(a[0]+b[0])-(c[0]+d[0]));
      for(let k=0;k<cuts.length;k+=2){
        const [a,d]=cuts[k],[b,c]=cuts[k+1];
        for(const sign of [-1,1]){
          // Start at the wide end for a well-defined normal on triangular tips.
          const points=b[0]-a[0]>c[0]-d[0]?[a,b,c,d]:[c,d,a,b];
          face(...points.map(p=>at(p,sign)),0xf9dea9,9);
        }
      }
    }
  }
}

function neck(g){
  const {face}=g;
  const radius=y=>11.8+.032*(328-y);
  const top=y=>17.12+.076*(328-y);
  const floor=y=>top(y)-6.9;
  const board=(u,v)=>{
    const y=57+271*v,x=radius(y)*(2*u-1);
    return [x,y,top(y)-(1.25-.8*(1-v))*(x/(11-.015*y))**2];
  };
  const underside=(u,v)=>{const [x,y]=board(u,v);return [x,y,floor(y)]};
  patch(g,24,20,board,ebony,4);
  patch(g,1,1,underside,ebony,4);
  for(const edge of [0,1]){
    patch(g,24,1,(u,v)=>mix(board(u,edge),underside(u,edge),v),ebony,4);
    patch(g,24,1,(u,v)=>mix(board(edge,u),underside(edge,u),v),ebony,4);
  }
  const nut=(u,v)=>{
    const x=(u-.5)*23.7;
    return [x,327.8+4*v,17.52-1.25*(x/6.08)**2-1.8*v*v];
  };
  const down=([x,y])=>[x,y,9.7];
  patch(g,24,6,nut,0x292525,4);
  for(const edge of [0,1]){
    patch(g,24,1,(u,v)=>mix(nut(u,edge),down(nut(u,edge)),v),ebony,4);
    patch(g,6,1,(u,v)=>mix(nut(edge,u),down(nut(edge,u)),v),ebony,4);
  }
  // Carved D section. The short deep heel fits into the upper block.
  const section=(u,v)=>{
    const y=188+144*v,depth=14+39*Math.exp(-((y-192)**2)/416)+4*v**12;
    return [-radius(y)*cos(PI*u),y,floor(y)-depth*sin(PI*u)];
  };
  patch(g,28,10,(u,v)=>section(u,v*.16),maple,2);
  patch(g,28,30,(u,v)=>section(u,.16+v*.84),0xe3b16b,9);
  for(const v of [0,1]){
    const p=section(0,v),q=section(1,v);
    for(let j=0;j<28;j++){
      const a=section(j/28,v),b=section((j+1)/28,v);
      const mid=mix(p,q,.5);
      face(mid,a,b,b,v?0xc18443:maple,2);
    }
  }
}

function pegbox(g){
  const {tube,orb}=g;
  const z=y=>3-.24*(y-328)+.003*(y-353)**2-3.3*Math.exp(-((y-328)**2)/76);
  const width=y=>12.1-.045*(y-328);
  const wood=0xd98036, inset=0x743017;
  for(const s of [-1,1]){
    // Rails and the recessed floor of the open box.
    const wall=(u,v,inside)=>{
      const y=328+73*v;
      return [s*(width(y)-(inside?4:0)),y,z(y)-12+23*u];
    };
    for(const inner of [true,false])patch(g,1,24,(u,v)=>wall(u,v,inner),inner?inset:wood,2);
    for(const edge of [0,1]){
      patch(g,1,24,(u,v)=>mix(wall(edge,v,true),wall(edge,v,false),u),wood,2);
      patch(g,1,1,(u,v)=>mix(wall(u,edge,true),wall(u,edge,false),v),wood,2);
    }
    patch(g,1,24,(u,v)=>{
      const y=328+73*v;
      return [s*u*(width(y)-4),y,z(y)-8.8];
    },0x502113,2);
    patch(g,8,24,(u,v)=>{
      const y=328+73*v;
      return [s*u*width(y),y,z(y)-12-1.7*sin(PI*u)];
    },maple,2);
    patch(g,1,1,(u,v)=>[s*u*(width(332)-4),332,z(332)-9+18*v],inset,2);
  }
  // The two spirals are reliefs, with a changing width, bevel and deeply
  // recessed groove, converging into the raised eye of the scroll.
  const cy=414,cz=-5;
  orb([0,cy,cz],11.4,20.1,20.1,maple,2,32);
  for(const s of [-1,1]){
    const volute=(u,v)=>{
      const angle=-.47+u*4.5*PI;
      const r=22.6-18.9*u-8.4*v*(1-.77*u**6);
      const ridge=2.1*(1-Math.exp(-22*v))*(1-Math.exp(-22*(1-v)));
      const x=8.2+11.8*u+ridge-1.4*v;
      return [s*x,cy-r*cos(angle),cz+r*sin(angle)];
    };
    for(const [lo,hi,col] of [[0,.10,0x52210f],[.10,.2,0xe79a46],[.2,1,wood]]){
      patch(g,112,4,(u,v)=>volute(u,lo+v*(hi-lo)),col,2);
    }
    patch(g,112,1,(u,v)=>{
      const p=volute(u,0);
      return [p[0]*(1-v),p[1],p[2]];
    },maple,2);
    orb([s*20,cy,cz],3.6,5.5,5.5,0xd26929,2,16);
    orb([s*22.6,cy,cz],1.25,3.2,3.2,0xb25122,2,12);
  }
  for(let i=0;i<4;i++){
    const side=i<2?-1:1,y=[356,388,372,340][i],h=z(y),w=width(y);
    const point=x=>[side*x,y,h];
    tube(point(-w-1),point(25),3.4,ebony,4.7,4,16);
    orb(point(-w-1),1.4,3.5,3.5,ebony,4,12);
    for(const [a,b,r,r2,color] of [[w,w+2,5.6,5.6,ebony],[18,20,5.2,6.8,ebony],[20,21,6.9,6.9,brass],[21,24,6.9,5.2,ebony]]){
      tube(point(a),point(b),r,color,r2,color===ebony?4:3,20);
    }
    const angle=[.4,-.74,.61,-.34][i];
    patch(g,24,18,(u,v)=>{
      const a=tau*u,b=PI*(.001+.998*v);
      const width=(.86+.21*v)*sin(b);
      const l=12.9*width*cos(a),k=5*width*sin(a);
      return [side*(35-12.9*cos(b)),y+l*cos(angle)-k*sin(angle),h+k*cos(angle)+l*sin(angle)];
    },ebony,4);
    orb(point(47.7),.85,2.1,2.1,0xfaf1d7,0,10);
    const a=stringPoint(i,328), b=[(i-1.5)*3.05,y,h+4.6];
    tube(a,b,.48-i*.055,steel,.48-i*.055,3,8);
    const winding=t=>[b[0]-side*3.2*t,y+4.6*sin(tau*5*t),h+4.6*cos(tau*5*t)];
    for(let j=0;j<60;j++)tube(winding(j/60),winding((j+1)/60),.4,silk[i],.4,0,5);
  }
}

function tail(g){
  const {tube,orb,block}=g;
  // The tailpiece arches along the instrument as well as across the strings.
  const top=(u,v)=>{
    const w=6.8+13*v**3+1.3*cos(2*PI*v);
    return [u*w,-150+91*v-4*v**5*u*u,15+17*v+2.5*sin(PI*v)-(1.6+2*v*v)*u*u];
  };
  patch(g,24,20,(u,v)=>top(2*u-1,v),ebony,4);
  patch(g,24,20,(u,v)=>add(top(2*u-1,v),[0,0,-5]),ebony,4);
  for(const side of [-1,1]){
    patch(g,20,1,(u,v)=>add(top(side,u),[0,0,-5*v]),ebony,4);
    patch(g,24,1,(u,v)=>add(top(2*u-1,(side+1)/2),[0,0,-5*v]),ebony,4);
    const a=[side*4,-143,12],b=[side*5,-161,6],c=[side*6,-166,-14];
    tube(a,b,1.4,ebony,1.4,4);
    tube(b,c,1.4,ebony,1.4,4);
    tube(c,[0,-166,-20],1.4,ebony,1.4,4);
  }
  block([0,-157.5,4],27,7,3.4,ebony,4);
  tube([0,-155,-14],[0,-167,-14],5.8,ebony,5.8,4);
  tube([0,-166,-14],[0,-167,-14],6,brass,6,3);
  orb([0,-171,-14],8,5,8,ebony,4,16);
  orb([0,-175,-14],2.5,1.45,2.5,brass,3,12);
  const fret=t=>top(t/12-1,.969);
  for(let j=0;j<24;j++)tube(fret(j),fret(j+1),.77,ivory,.77,0,8);
  for(let i=0;i<4;i++){
    const x=9*(i-1.5),z=top(x/18.8,.94)[2]+.4;
    const anchor=i===3?[x,-57,z]:[x,-65.2,z],start=stringPoint(i,0),wrap=mix(anchor,start,.28);
    tube(anchor,wrap,.79,silk[i],.65,0,8);
    tube(wrap,start,.5-i*.062,steel,.5-i*.062,3,8);
    if(i!==3){
      orb([x,-66,z-.32],2.1,3.1,.9,0x0d0a08,5,12);
      tube(anchor,[x,-66,z-1],.8,silk[i],.8,0,8);
      continue;
    }
    orb(anchor,1.6,2,1.8,brass,3,10);
    // E-string fine tuner, with a recessed washer and knurled thumb screw.
    const a=[x,-69,z],b=add(a,[0,0,3.6]);
    tube(anchor,add(a,[0,0,-2]),1.6,0x88837e,1.8,3);
    tube(add(a,[0,0,-5]),a,2.3,0x42362e,2.3,3);
    tube(a,b,1.25,brass,1.25,3);
    tube(b,add(b,[0,0,1.7]),2.4,steel,2.4,3,16);
    orb(add(b,[0,0,1.7]),2.4,2.4,.65,brass,3,12);
    for(let k=0;k<10;k++){
      const l=add(b,[2.39*cos(k*tau/10),2.39*sin(k*tau/10),0]);
      tube(l,add(l,[0,0,1.6]),.16,brass,.16,3,4);
    }
  }
}

export function addFittings(geo,arch){
  bridge(geo,arch);
  neck(geo);
  pegbox(geo);
  tail(geo);
}
