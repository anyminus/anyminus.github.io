import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPerformer,fingering} from '../sandbox/violin/performer.mjs';
import {stringPoint} from '../sandbox/violin/geometry.mjs';
import {planStrokes} from '../sandbox/violin/strokes.mjs';
import {arrangement} from '../sandbox/violin/score.mjs';

const note={s:1,contact:30,stop:0,stroke:0,playing:true,robot:true};

test('tilted ribbon keeps its low edge on the string and moves the grip',()=>{
  const draw=createPerformer();
  const grips=[];
  for(const tilt of [0,12,35]){
    draw({...note,angle:0,tilt},1);
    const at=draw.handPose.at;
    const edge=at([0,4.5,0]),other=at([0,-4.5,0]);
    assert.ok(Math.abs(edge[2]-stringPoint(1,30)[2]-1.159)<.001);
    assert.ok(other[2]>=edge[2]);
    grips.push(at([250,0,15])[1]);
  }
  assert.ok(grips[0]<grips[1]&&grips[1]<grips[2]);
});

test('bow stays in range and reconnects at note boundaries at all tempos',()=>{
  const notes=arrangement().violin;
  for(const speed of [.1,.3,.7])for(const rate of [.5,1,1.5]){
    const at=planStrokes(notes,speed,rate);
    let prev=at(-1,0);
    for(const [i,{start,duration}] of notes.entries()){
      assert.ok(Math.abs(at(i,start)-prev)<1e-7);
      const end=at(i,start+duration);
      assert.ok(Math.abs(end)<=142.00001);
      assert.ok(Math.abs(end-prev)<=duration*speed*1000/rate+1e-7);
      assert.ok(Math.abs(end-prev)>.00001);
      prev=end;
    }
  }
});

test('open string and stopped notes use the expected finger and sounding length',()=>{
  for(const [n,finger] of [-1,0,0,1,1,2,2,3,3].entries()){
    const pose=fingering(1-2**(-n/12));
    assert.equal(pose.finger,finger);
    assert.ok(Math.abs(pose.y-328*2**(-n/12))<1e-6);
  }
});

test('the ribbon follows the string, with no geometry rebuild when switching hands',()=>{
  const draw=createPerformer();
  const both=draw(note,1);
  const bow=draw({...note,robot:false},1);
  assert.ok(both.length>bow.length && bow.buffer===both.buffer);
  for(const s of [0,.5,1,2,3]){
    const angle=-Math.atan(2.5*(s-1.5)/(11-.015*note.contact));
    const [x,,z]=stringPoint(s,note.contact);
    const data=draw({...note,robot:false,s,stroke:100},1);
    let distance=Infinity;
    for(let i=0;i<data.length;i+=10)if(data[i+9]===7)
      distance=Math.min(distance,-Math.sin(angle)*(data[i]-x)+Math.cos(angle)*(data[i+2]-z));
    assert.ok(Math.abs(distance-.65)<.1);
  }
  const shifted={...note,s:3,stop:1-2**(-19/12)};
  draw(shifted,1/60);
  assert.ok(draw.moving);
  for(let i=0;i<30;i++)draw(shifted,1/60);
  assert.equal(draw.moving,false);
  assert.ok(both.every(Number.isFinite));
});
