// All distances in millimetres. Rigid parts are tessellated just once.
import {mesh,add,sub,mul,unit,cross,stringPoint} from './geometry.mjs';

const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],tau=Math.PI*2;
const silver=0xbbcbd6, light=0xe2e7ea, dark=0x172537, blue=0x475c73,
      black=0x10141e, cyan=0x63bed0, pad=0xcccfd1, ivory=0xffedcc;
const build=fn=>{const m=mesh();fn(m);return m.finish()};

// Turn a radius/height profile on a lathe. The end faces share no normals
// with the sides, so even very thin turned parts keep a crisp highlight.
function lathe(m,rows,n=12){
  const ring=Array.from({length:n},(_,i)=>[Math.cos(tau*i/n),Math.sin(tau*i/n),0]);
  const xyz=(v,r,z)=>[v[0]*r,v[1]*r,z];
  for(let k=1;k<rows.length;k++){
    const [a,r]=rows[k-1],[b,s,c,mat=3]=rows[k];
    const len=Math.hypot(a-b,r-s);
    const normal=v=>xyz(v,(b-a)/len,(r-s)/len);
    for(let i=0;i<n;i++){
      const u=ring[i],v=ring[(i+1)%n];
      m.face(xyz(u,r,a),xyz(v,r,a),xyz(v,s,b),xyz(u,s,b),c,mat,
        [normal(u),normal(v),normal(v),normal(u)]);
    }
  }
}

function bow(m){
  const wood=0xaf5423,ebony=0x201b21;
  // Ribbon with a continuous contact surface. The stick has a reverse
  // camber and a taper from the button to the tip.
  m.block([-42,0,0],617,9.1,1.15,ivory,7);
  for(const side of [-1,1])m.tube([-350,side*4.5,0],[267,side*4.5,0],.58,ivory,.58,7,6);
  const stick=x=>[x,0,9.9+10*((x-8)/351)**2];
  const radius=x=>3.2+x*.004;
  for(let i=0;i<42;i++){
    const x=-347+i*16.5,y=x+16.5;
    m.tube(stick(x),stick(y),radius(x),wood,radius(y),8,12);
  }
  // Tip plate and the swept head, extruded across the hair.
  function extrude(profile,w,colour,mat){
    const p=(i,side)=>[profile[i][0],w*side,profile[i][1]];
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length;
      m.face(p(i,-1),p(j,-1),p(j,1),p(i,1),colour,mat);
    }
    for(let i=1;i<profile.length-1;i++)for(const s of [-1,1])
      m.face(p(0,s),p(i,s),p(i+1,s),p(i+1,s),colour,mat);
  }
  extrude([[-354,.5],[-334,.5],[-339,11],[-346,22],[-352,17]],5,wood,8);
  extrude([[-347,22],[-339,11],[-334,16],[-321,20]],3,wood,8);
  m.block([-344,0,.25],21,10.4,1.5,ivory,7);
  // Silver wire winding, leather grip, ferrule and mother-of-pearl eye.
  m.tube(stick(182),stick(225),4.45,silver,4.6,3,12);
  for(let i=183;i<225;i+=2)m.tube(stick(i),stick(i+.6),4.75,light,4.75,3,10);
  m.tube(stick(225),stick(252),5.2,black,5.2,4,12);
  extrude([[259,-.65],[323,-.65],[323,16],[272,13],[270,7],[266,4],[259,3]],6,ebony,4);
  m.block([263,0,1.9],10,13,5.6,silver,3);
  m.block([323,0,7.4],1.6,12.4,16,silver,3);
  m.block([294,0,-.7],48,7,.45,light,3);
  for(const side of [-1,1]){
    for(const [r,offset,col] of [[4.9,6.2,silver],[4.1,6.4,black],[2.65,6.6,0xc5e5db]]){
      const p=[299,side*offset,7];
      m.tube([299,side*5.8,7],p,r,col,r,3,18);
      m.tube(p,add(p,[0,.06*side,0]),r,col,0,3,18);
    }
  }
  m.tube(stick(322),stick(346),4.9,silver,4.9,3,12);
  m.tube(stick(328),stick(340),5,ebony,5,4,12);
  m.tube(stick(346),stick(346.3),4.9,light,0,3,12);
}

// The arm is a bundle of tendons connected to a machined cuff.
function wrist(m){
  m.orb([0,0,0],15,15,15,dark,3,12);
  lathe(m,[[6,0],[6,14,black],[8,17,silver],[11,17,dark],[12,19,light],
    [16,19,silver],[16,18,black],[19,18,black],[19,19,silver],
    [22,19,cyan,6],[29,19,silver],[29,18,black],[31,18,black],[31,19,silver],
    [35,19,silver],[36,17,light],[36,0,dark]],20);
  for(let i=0;i<26;i++){
    const u=i*tau/26,r=i%2?16:10.8;
    const p=z=>[(r+z*.022)*Math.cos(u+z*.0017),(r+z*.022)*Math.sin(u+z*.0017),z];
    const c=i%4===0?cyan:i%3===0?blue:silver;
    const mat=c===cyan?12:11,end=166+6*Math.cos(i*3);
    m.tube(p(36),p(113),1.09,c,1,mat,6);
    const start=m.data.length;
    m.tube(p(113),p(end),1,c,.72,mat,6);
    for(let k=start;k<m.data.length;k+=10)if(m.data[k+2]>114)m.data[k+9]=mat+.99;
  }
}

function parts(){
  const hinge=build(m=>{
    lathe(m,[[-.95,0],[-.95,.5,black],[-.92,.55,light],[-.91,.8,cyan,6],
      [-.87,.82,silver],[-.87,.9,dark],[-.75,1,light],[-.62,1,blue],
      [-.59,.91,dark],[.59,.91,dark],[.62,1,silver],[.75,1,blue],
      [.87,.9,light],[.87,.82,dark],[.91,.8,silver],[.92,.55,cyan,6],
      [.95,.5,light],[.95,0,black]],16);
  });
  const link=build(m=>{
    lathe(m,[[0,.58],[.16,.92,silver],[.22,.92,blue],[.25,.86,light],
      [.76,.86,blue],[.79,.92,light],[.84,.92,blue],[1,.58,silver]],12);
    for(const x of [-.84,.84]){
      m.tube([x,0,.14],[x,0,.86],.17,light,.17,3,5);
      m.tube([x*.74,.6,.24],[x*.74,.6,.76],.062,cyan,.062,6,4);
    }
  });
  return {hinge,link,cuff:build(wrist),bow:build(bow),
    palm:build(m=>m.orb([0,0,0],1,1,1,dark,3,12)),
    tip:build(m=>m.orb([0,0,0],1,1,1,pad,5,16))};
}

// Skin the mechanical joints by rigid transformation. Only positions and
// normals change from frame to frame. The interleaved buffer is reused.
function stream(){
  let data,offset,first;
  function start(){offset=0}
  function put(part,p,u,v,w){
    if(!data){offset+=part.length;return}
    const [ax,ay,az]=u,[bx,by,bz]=v,[cx,cy,cz]=w,[ox,oy,oz]=p;
    const a=1/(ax*ax+ay*ay+az*az),b=1/(bx*bx+by*by+bz*bz),c=1/(cx*cx+cy*cy+cz*cz);
    if(first)data.set(part,offset);
    for(let i=0,j=offset;i<part.length;i+=10,j+=10){
      const x=part[i],y=part[i+1],z=part[i+2];
      data[j]=ox+ax*x+bx*y+cx*z;
      data[j+1]=oy+ay*x+by*y+cy*z;
      data[j+2]=oz+az*x+bz*y+cz*z;
      const nx=part[i+3]*a,ny=part[i+4]*b,nz=part[i+5]*c;
      data[j+3]=ax*nx+bx*ny+cx*nz;
      data[j+4]=ay*nx+by*ny+cy*nz;
      data[j+5]=az*nx+bz*ny+cz*nz;
    }
    offset+=part.length;
  }
  function finish(){
    if(!data){data=new Float32Array(offset);first=true;return null}
    first=false;
    return offset===data.length?data:data.subarray(0,offset);
  }
  return {start,put,finish};
}

// Adjacent semitones in first position alternate between a low and a
// high placement of the same finger. Above first position shift the hand.
export function fingering(stop){
  const step=Math.round(-12*Math.log2(1-stop));
  const finger=step===0?-1:Math.min(3,Math.floor((step-1)/2));
  const y=328*(1-stop);
  return {finger,y,centre:step?y+17*(finger-1.5):269};
}

export function createPerformer(){
  const form=parts(),buffer=stream();
  const put=buffer.put;
  function axis(part,p,z,r,ref){
    const x=unit(cross(ref,z)),y=cross(z,x);
    put(part,p,mul(x,r),mul(y,r),mul(z,r));
  }
  function bone(a,b,r,ref){
    const d=sub(b,a),u=unit(cross(d,ref)),v=cross(unit(d),u);
    put(form.link,a,mul(u,r),mul(v,r),d);
  }
  function digit(points,r,hingeAxis,world){
    for(let i=0;i<points.length-1;i++){
      const p=world(points[i]),q=world(points[i+1]);
      axis(form.hinge,p,hingeAxis,r*1.26,Z);
      bone(p,q,r,hingeAxis);
      r*=.91;
    }
    const p=world(points.at(-1));
    put(form.tip,p,mul(X,4.4),mul(Y,4.4),mul(Z,5));
  }
  const same=p=>p;
  let centre,h,contactLevel,tilt;
  const press=[0,0,0,0], reach=[0,0,0,0];
  function draw(state,dt=1/60){
    const {s,stop,stroke,playing,robot,contact,force=.7,point=stringPoint}=state;
    const {finger,y,centre:target}=fingering(stop);
    draw.moving=false;
    const approach=(v,to,k)=>{
      if(v==null||dt>.25)return to;
      const diff=(v-to)*Math.exp(-Math.max(.001,dt)*k);
      if(Math.abs(diff)<.002)return to;
      draw.moving=true;
      return to+diff;
    };
    centre=approach(centre,target,36);
    h=approach(h,playing?0:8,52);
    contactLevel=approach(contactLevel,force,40);
    for(let i=0;i<4;i++){
      press[i]=approach(press[i],playing&&i===finger?1:0,65);
      const distance=i===finger?y-centre-(1.5-i)*17:0;
      reach[i]=approach(reach[i],distance,75);
    }
    const tangent=-Math.atan(2.5*(s-1.5)/(11-.015*contact));
    tilt=approach(tilt,playing?tangent:.114,64);
    const angle=state.angle??tilt;
    const U=[Math.cos(angle),0,Math.sin(angle)],normal=cross(U,Y);
    // Roll towards the scroll about the lower edge of the ribbon.
    // The stick, hair and finger contact points all share this frame.
    const roll=(state.tilt??0)*Math.PI/180;
    const V=add(mul(Y,Math.cos(roll)),mul(normal,-Math.sin(roll))),W=cross(U,V);
    const edge=4.5*Math.sin(roll);
    const base=add(add(point(s,contact),mul(U,stroke)),mul(normal,1.25-.13*contactLevel+h+edge));
    const at=([x,y,z])=>add(base,add(mul(U,x),add(mul(V,y),mul(W,z))));
    function pose(withHands){
      buffer.start();
      put(form.bow,base,U,V,W);
      if(!withHands)return buffer.finish();
      // Curled index to pinky. Thumb sits opposite the second finger
      // between the leather grip and the frog.
      const wristR=at([300,27,74]);
      const arm=unit([-.73-.0007*stroke,-.12,.92]);
      axis(form.cuff,wristR,arm,1,Y);
      const palmR=at([284,13,52]);
      bone(wristR,palmR,13,Y);
      put(form.palm,palmR,mul(U,33),mul(V,10),mul(W,12));
      for(let i=0;i<4;i++){
        const x=248+21*i;
        digit([[258+16*i,8,49],[x+3,-9,37+i],[x,-10,20+i],[x-3,-6,6+i*5]],5.4,U,at);
      }
      digit([[280,19,46],[262,21,25],[254,7,11]],6.3,U,at);
      // The left wrist turns around the neck. At high positions the heel
      // and the edge of the upper bout require the thumb to move back.
      const high=Math.max(0,Math.min(1,(239-centre)/60));
      const wristL=[54+47*high,centre+12,-31];
      axis(form.cuff,wristL,unit([-.21,.26,-1]),1,Y);
      const palmL=[44+46*high,centre,-3];
      bone(wristL,palmL,13,Y);
      put(form.palm,palmL,[11,0,0],[0,31,0],[0,0,18]);
      for(let i=0;i<4;i++){
        const line=centre+(1.5-i)*17;
        const yy=line+reach[i]*press[i];
        const tip=point(s,yy);
        tip[2]+=5.45+(1-press[i])*(8+Math.abs(i-1.5)*1.65+(state.spread||0));
        const root=[palmL[0]-1,line,9];
        const knuckle=[35+high*18,line,tip[2]+9];
        const end=[tip[0]+14,yy,tip[2]+14];
        digit([root,knuckle,end,tip],4.76,Y,same);
      }
      const thumbY=Math.max(214,centre+18);
      digit([[wristL[0]-6,centre+15,-22],[12+high*30,thumbY,-22],[-18,thumbY,-8],[-17,thumbY,8]],6,Y,same);
      return buffer.finish();
    }
    draw.handPose={s,centre,press,reach,point,stroke,force,at};
    return pose(robot&&!state.skin);
  }
  // Measure the maximum vertex count and seed the static attributes.
  const rest={s:2,stop:0,stroke:0,playing:false,robot:true,contact:30};
  draw(rest,1);draw(rest,1);
  centre=h=contactLevel=tilt=undefined;
  return draw;
}
