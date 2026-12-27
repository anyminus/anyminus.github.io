import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindGestures} from '../sandbox/violin/gestures.mjs';
import {buildBody,arch} from '../sandbox/violin/body.mjs';
import {shots,presets,stringPath} from '../sandbox/violin/scene.mjs';
import {stringPoint} from '../sandbox/violin/geometry.mjs';
test('touch zoom is anchored, allows pan, and returns to rotation after pointer cancellation',()=>{
 const camera={zoom:1,dx:0,dy:0,change(){},rotate(x,y){this.drag=[x,y]},reset(){this.zoom=1;this.dx=this.dy=0}};
 const canvas={setPointerCapture(){},getBoundingClientRect:()=>({width:390,height:650,left:10,top:15}),addEventListener(key,fn){this[key]=fn}};
 bindGestures(canvas,camera);
 const touch=(pointerId,clientX,clientY)=>({button:0,pointerId,clientX,clientY});
 canvas.onpointerdown(touch(1,90,210));canvas.onpointerdown(touch(2,190,210));
 canvas.onpointermove(touch(1,40,210));canvas.onpointermove(touch(2,240,210));
 assert.equal(camera.zoom,2);assert.equal(camera.dx,65);assert.equal(camera.dy,130);
 assert.equal(camera.drag,undefined);
 canvas.onpointermove(touch(1,90,210));canvas.onpointermove(touch(2,190,210));
 assert.equal(camera.zoom,1);assert.equal(camera.dx,0);assert.equal(camera.dy,0);
 canvas.onpointercancel(touch(1,90,210));
 canvas.onpointermove(touch(2,195,210));assert.deepEqual(camera.drag,[.04,0]);
 canvas.onlostpointercapture(touch(2,195,210));
 canvas.wheel({...touch(0,210,310),deltaY:-9000,deltaMode:0,preventDefault(){}});
 assert.equal(camera.zoom,5);
 canvas.ondblclick();assert.equal(camera.zoom,1);assert.equal(camera.dx,0);
});
test('mesh, carved arch and all camera positions have finite coordinates',()=>{
 const shell=buildBody();
 assert.equal(shell.length%30,0);assert.ok(shell.every(Number.isFinite));
 assert.ok(arch(0,0)>arch(45,0));assert.ok(arch(0,20)>arch(0,180));
 assert.equal(presets.length,shots.length);
 for(const view of presets){
   assert.equal(view.length,7);
   assert.ok(view.every(Number.isFinite)&&view[2]>0&&view[5]>0);
 }
});
test('the vibrating string stays pinned to bridge, finger and nut',()=>{
 const state={playing:true,s:1,stop:.25,force:.7,phase:.25};
 const p=stringPath(state);
 assert.deepEqual(p(1,0),stringPoint(1,0));assert.deepEqual(p(1,328),stringPoint(1,328));
 assert.deepEqual(p(2,100),stringPoint(2,100));
 const y=328*(1-state.stop);
 assert.equal(p(1,y)[0],stringPoint(1,y)[0]);
 assert.ok(p(1,y)[2]<stringPoint(1,y)[2]);
 assert.notEqual(p(1,y/2)[0],stringPoint(1,y/2)[0]);
});
