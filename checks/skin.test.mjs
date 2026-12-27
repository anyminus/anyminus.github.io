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
   assert.ok(out.some((mat,k)=>k%10===9&&mat>17.85));
 }
});

test('bow stays against thumb, index and pinky pads throughout a stroke',async()=>{
 const b=await readFile(new URL('../sandbox/violin/hand/right.glb',import.meta.url));
 const draw=decodeHand(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
 const left=leftPose({centre:269,s:2,press:[0,0,0,0],reach:[0,0,0,0]});
 for(const motion of [-142,0,142])for(const force of [.1,.7,2]){
   const vertices=draw(rightPose(motion,force),left);
   const gaps=[Infinity,Infinity,Infinity];
   for(let i=0;i<vertices.length/2;i+=10){
     if(vertices[i+9]<17)continue;
     const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
     const pad=x>237&&x<260&&y<0?0:x>210&&x<233&&y>0?1:x>286&&x<307?2:-1;
     if(pad<0)continue;
     const r=x>225&&x<252?5.2:x>=182&&x<=225?4.75:3.2+x*.004;
     const dz=z-(9.9+10*((x-8)/351)**2);
     gaps[pad]=Math.min(gaps[pad],Math.hypot(y,dz)-r);
   }
   // Allow up to 1.5 mm of pad compression at contact.
   for(const gap of gaps)assert.ok(gap<=0&&gap>=-1.5);
 }
});
