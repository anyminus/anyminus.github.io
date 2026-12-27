import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeHand} from '../sandbox/violin/skin.mjs';
import {leftPose,rightPose} from '../sandbox/violin/pose.mjs';
test('human hand mesh follows the pose and reuses its vertex buffer',async()=>{
 const b=await readFile(new URL('../sandbox/violin/hand/right.glb',import.meta.url));
 const draw=decodeHand(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
 let result,initial;
 for(const i of [0,1,2,3]){
   const left=leftPose({centre:264,s:i,press:[0,1,2,3].map(x=>+(x===i)),reach:[0,0,0,0]});
   const out=draw(rightPose(i*60-90),left);
   assert.equal(out.length%30,0);assert.ok(out.every(Number.isFinite));
   if(!result){result=out;initial=out.slice(0,100)}
   else {assert.equal(result,out);assert.notDeepEqual(out.slice(0,100),initial)}
   assert.ok(out.some((mat,k)=>k%10===9&&mat===15));
 }
});
