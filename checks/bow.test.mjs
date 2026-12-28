import test from 'node:test';
import assert from 'node:assert/strict';
import {bowedString} from '../sandbox/violin/bow.mjs';
for(const modern of [false,true]){
const version=modern ? "v10 " : "v9 ";
test(version+'four strings sustain the requested period at normal pressure',()=>{
 for(const r of [44100,48000])for(let n=55;n<=76;n++){
   const x=new Float32Array(r*.45|0),hz=440*2**((n-69)/12);
   const base=[55,62,69,76].findLast(k=>k<=n);
   bowedString(x,r,hz,30/328*2**((n-base)/12),.7,.3,base===55?.334:.199,12,n!==base,4.3,modern);
   let energy=0,delta=0;
   for(let i=x.length>>1;i<x.length;i++){
     energy+=x[i]**2;delta+=(x[i]-x[i-Math.round(r/hz)])**2;
   }
   assert.ok(energy>1&&delta/energy<.22, [n,r,delta/energy].join(' '));
 }
});
test(version+'extreme bow settings remain bounded',()=>{
 for(const speed of [.1,.7])for(const force of [.1,2])for(const b of [.03,.35]){
   const x=new Float32Array(12000);
   bowedString(x,48000,440,b,force,speed,.199,35,true,4.3,modern);
   assert.ok(x.every(y=>Number.isFinite(y)&&Math.abs(y)<2.601));
 }
});

// Period alone also passes an octave error. Track amplitude and phase of
// the requested fundamental in two consecutive Hann-weighted windows.
function fundamental(x,offset,size,step){
  let re=0,im=0;
  for(let i=0;i<size;i++){
    const sample=x[offset+i]*(.5-.5*Math.cos(2*Math.PI*i/size));
    re+=sample*Math.cos((offset+i)*step);
    im-=sample*Math.sin((offset+i)*step);
  }
  return {re,im,amplitude:4*Math.hypot(re,im)/size};
}

test(version+'short attacks and sustained fundamentals across G3–C7',()=>{
  for(const rate of [44100,48000,96000])for(let n=55;n<=96;n++){
    const base=[55,62,69,76].findLast(k=>k<=n);
    const hz=440*2**((n-69)/12),step=2*Math.PI*hz/rate;
    const z=[.334,.186,.192,.188][(base-55)/7];
    const x=new Float32Array(rate/2),size=rate/10;
    bowedString(x,rate,hz,30/328*2**((n-base)/12),.7,.3,z,12,n!==base,4.3,modern);
    const label=[n,rate].join(' ');
    const attack=x.subarray(0,rate/50);
    const rms=Math.sqrt(attack.reduce((a,y)=>a+y*y,0)/attack.length);
    assert.ok(x[0]===0&&rms>.25&&rms<.7,label);
    const a=fundamental(x,3*size,size,step),b=fundamental(x,4*size,size,step);
    assert.ok(a.amplitude>.55&&b.amplitude>.55,label);
    const phase=Math.atan2(a.re*b.im-a.im*b.re,a.re*b.re+a.im*b.im);
    const cents=1200*Math.log2(1+phase/(size*step));
    assert.ok(Math.abs(cents)<5,label+' cents '+cents);
  }
});

test(version+'near-bridge slip does not extinguish the fundamental',()=>{
  for(const [hz,z,base] of [[220,.334,196],[440,.192,440],[880,.188,659],[2093,.188,659]]){
    for(const force of [.1,2])for(const speed of [.1,.7]){
      const x=new Float32Array(48000);
      bowedString(x,48000,hz,10/328*hz/base,force,speed,z,35,hz!==base,4.3,modern);
      const tail=fundamental(x,43200,4800,2*Math.PI*hz/48000);
      assert.ok(tail.amplitude>.35,[hz,force,speed,tail.amplitude].join(' '));
    }
  }
});
}
