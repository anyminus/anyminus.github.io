import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPerformer,fingering} from '../sandbox/violin/performer.mjs';
import {stringPoint} from '../sandbox/violin/geometry.mjs';

const note={s:1,contact:30,stop:0,stroke:0,playing:true,robot:true};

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
