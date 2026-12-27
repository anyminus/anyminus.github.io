import test from 'node:test';
import assert from 'node:assert/strict';
import {bowedString} from '../sandbox/violin/bow.mjs';
test('four strings sustain the requested period at normal pressure',()=>{
 for(const r of [44100,48000])for(let n=55;n<=76;n++){
   const x=new Float32Array(r*.45|0),hz=440*2**((n-69)/12);
   const base=[55,62,69,76].findLast(k=>k<=n);
   bowedString(x,r,hz,30/328*2**((n-base)/12),.7,.3,base===55?.334:.199,12,n!==base);
   let energy=0,delta=0;
   for(let i=x.length>>1;i<x.length;i++){
     energy+=x[i]**2;delta+=(x[i]-x[i-Math.round(r/hz)])**2;
   }
   assert.ok(energy>1&&delta/energy<.22, [n,r,delta/energy].join(' '));
 }
});
test('extreme bow settings remain bounded',()=>{
 for(const speed of [.1,.7])for(const force of [.1,2])for(const b of [.03,.35]){
   const x=new Float32Array(12000);
   bowedString(x,48000,440,b,force,speed,.199,35,true);
   assert.ok(x.every(y=>Number.isFinite(y)&&Math.abs(y)<2.601));
 }
});
