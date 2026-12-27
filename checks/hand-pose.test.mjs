import {test} from 'node:test';
import assert from 'node:assert/strict';
import {leftPose,rightPose} from '../sandbox/violin/pose.mjs';
import {fingering} from '../sandbox/violin/performer.mjs';
import {arrangement} from '../sandbox/violin/score.mjs';
import {stringPoint,sub} from '../sandbox/violin/geometry.mjs';

const segments=[[1,28,27,13],[6,35,20,10],[11,38,22,11],[16,34,20,10],[21,28,17,10]];
const distance=(a,b)=>Math.hypot(...sub(a,b));
function checkHand(joints){
  assert.equal(joints.length,25);
  assert.ok(joints.flat().every(Number.isFinite));
  for(const [i,...lengths] of segments){
    lengths.forEach((n,j)=>assert.ok(Math.abs(distance(joints[i+j],joints[i+j+1])-n)<.001));
    if(i>1)assert.ok(Math.abs(distance(joints[0],joints[i])-72)<13);
  }
}

test('each played pitch stops at the correct pad without stretching the bones',()=>{
  const strings=[55,62,69,76];
  const notes=new Set(arrangement().violin.map(e=>e.midi));
  for(const midi of notes){
    const s=strings.findLastIndex(o=>o<=midi);
    const {centre,finger,y}=fingering(1-2**(-(midi-strings[s])/12));
    const press=[0,1,2,3].map(i=>+(i===finger));
    const point=(s,y)=>{
      const p=stringPoint(s,y);
      p[2]-=1.05+(328-y)*.019;
      return p;
    };
    const joints=leftPose({s,centre,press,reach:[0,0,0,0],point});
    checkHand(joints);
    for(let i=0;i<4;i++){
      const pad=joints[9+5*i];
      if(i!==finger)assert.ok(pad[2]>point(s,pad[1])[2]+15);
      else{
        const target=point(s,y);
        target[2]+=7.3;
        assert.ok(distance(pad,target)<1e-5);
      }
    }
  }
});

test('bow wrist rolls without unseating the fingers, thumb opposes the middle finger',()=>{
  const rest=rightPose();
  for(const stroke of [-145,-70,0,70,145])for(const force of [.1,.7,2]){
    const hand=rightPose(stroke,force);
    checkHand(hand);
    for(const i of [4,9,14,19,24])assert.deepEqual(hand[i],rest[i]);
    assert.ok(hand[4][1]<0&&hand[14][1]>0);
    assert.ok(Math.abs(hand[4][0]-hand[14][0])<3);
    if(stroke)assert.ok(distance(hand[0],rest[0])>2);
  }
});
