// World-space left and bow-local right joint centres, WebXR hand order.
// The last joint on each finger lies inside the pad, not on the skin.
import {add,sub,mul,unit,cross,mix,stringPoint} from './geometry.mjs';

const lengths=[[35,20,10],[38,22,11],[34,20,10],[28,17,10]];
const {min,max,cos,sin,acos,hypot,atan2}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const around=(x,y,a)=>add(mul(x,cos(a)),mul(y,sin(a)));

// Fold the last two phalanges into a triangle with a coupled distal
// flexion, then solve the remaining two-link chain in the finger plane.
// Keep the pad planted on its target during a shift of the palm.
function curl(out,root,goal,pole,[a,b,c],flex=1){
  const delta=sub(goal,root), distance=hypot(...delta);
  const u=unit(delta),v=unit(cross(cross(u,pole),u));
  const bend=clamp((1-distance/(a+b+c))*2.6,.08,.93)*flex;
  const span=hypot(b+c*cos(bend),c*sin(bend));
  const angle=acos(clamp((a*a+distance*distance-span*span)/(2*a*distance),-1,1));
  const joint=add(root,mul(around(u,v,angle),a));
  const chord=sub(goal,joint);
  const distal=atan2(c*sin(bend),b+c*cos(bend));
  const dir=unit(chord),side=unit(cross(cross(u,v),dir));
  const end=add(joint,mul(around(dir,side,distal),b));
  out.push(root,joint,end,goal);
}

function knuckle(out,root,index){
  // Axes of the metacarpals diverge from the narrow carpus.
  const centre=mix(out[0],root,index===3?.34:.30);
  out.push(centre);
}

export function rightPose(stroke=0,force=.7){
  const roll=clamp(stroke/125,-1,1),load=clamp(force-.7,-.6,1.3);
  const wrist=[283+6*roll,-79+3*roll,70-5*roll-3*load];
  const joints=[wrist];
  // Thumb opposes the middle finger at the end of the leather winding.
  curl(joints,[261+3*roll,-55+2*roll,45-2*roll-load],
    [252,-7.1,6],[-.25,-.55,-1],[28,27,13],1.15);
  const roots=[[234,-17,55],[255,-11,57],[275,-11,54],[294,-19,51]];
  const tips=[[221,9.3,11.5],[253,11.5,4],[273,12,7],[294,1.4,26.6]];
  for(let i=0;i<4;i++){
    const [x,y,z]=roots[i];
    const root=[x+2*roll,y+2*roll,z+roll*(i-1.5)-load*(1.55-.4*i)];
    knuckle(joints,root,i);
    curl(joints,root,tips[i],[(i-1.5)*.09,1,.67],lengths[i]);
  }
  return joints;
}

export function leftPose({s,centre,press,reach,point=stringPoint}){
  const high=clamp((232-centre)/56,0,1);
  const across=(s-1.5)*4.7;
  // At the heel the wrist rolls to the side of the upper bout, instead
  // of passing through the plates. Thumb slides to support the heel.
  const wrist=[34+across+54*high,centre+3+18*high,-53+49*high];
  const joints=[wrist];
  const thumbY=max(201,centre+18);
  const thumbBase=[10+across*.4+49*high,centre+16+18*high,-24+26*high];
  const thumbTip=[-21.7-.024*(295-thumbY)+45*high,thumbY,9];
  curl(joints,thumbBase,thumbTip,[-1+high,.16,-.66+1.45*high],[28,27,13],.75);
  const roots=[[42,28,17],[46,9,20],[44,-10,17],[38,-28,12]];
  for(let i=0;i<4;i++){
    const [x,y,z]=roots[i];
    const root=[x+across+6*high,centre+y,z+high*26];
    const pressure=press[i],line=centre+(1.5-i)*17;
    const target=point(s,line+reach[i]*pressure);
    // Subtle stagger keeps the idle finger pads apart. A pressed pad
    // touches the centre line of the sounding string at the exact stop.
    target[0]+=(1-pressure)*(i-1.5)*1.6;
    target[2]+=7.3+(1-pressure)*(10+1.7*Math.abs(1.5-i));
    knuckle(joints,root,i);
    curl(joints,root,target,[.39,(1.5-i)*.055,1],lengths[i]);
  }
  return joints;
}
