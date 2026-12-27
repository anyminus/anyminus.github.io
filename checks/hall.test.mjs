import test from 'node:test';
import assert from 'node:assert/strict';
import {hallProfile,hallResponse,hallBands,hallTrim} from '../sandbox/violin/hall.mjs';

test('hall follows the measured E5 fundamental and bounds the correction across the bank',()=>{
  const keys=[57,60,64,67,69,72,76];
  for(let n=55;n<=96;n++){
    const profile=hallProfile(n);
    assert.ok(profile.length===16 && profile.every(v=>Number.isFinite(v)&&v>0));
    assert.ok(hallTrim(n)>.78 && hallTrim(n)<1.26);
    if(n>80) continue;
    const k=keys.reduce((a,b)=>Math.abs(a-n)<=Math.abs(b-n)?a:b);
    const bands=hallBands(k,n,440*2**((n-69)/12));
    assert.ok(bands.length<=9 && bands.length>0);
    for(const b of bands)assert.ok(b.hz>0 && b.hz<10000 && b.gain>=-10 && b.gain<=9 && b.q>0);
  }
  const eq=hallBands(76,76,659);
  assert.ok(eq.some(b=>b.hz===659 && b.gain>3));
  assert.ok(eq.some(b=>b.hz===1977 && b.gain<0));
});

function decay(channels,rate,f){
  // Two cascaded narrow resonators. Fit the decay to 40 ms energy bins.
  const bins=new Float64Array(36), theta=2*Math.PI*f/rate;
  const r=Math.exp(-Math.PI*f/(rate*5)), a=2*r*Math.cos(theta),b=r*r;
  for(const x of channels){
    let u=0,v=0,w=0,z=0;
    for(let i=0;i<1.6*rate;i++){
      const m=x[i]+a*u-b*v, n=m+a*w-b*z;
      v=u;u=m;z=w;w=n;
      const j=Math.floor(i*25/rate)-4;
      if(j>=0)bins[j]+=n*n;
    }
  }
  let xx=0,xy=0;
  for(const [i,p] of bins.entries()){
    const t=(i-17.5)/25;
    xx+=t*t;xy+=t*10*Math.log10(p);
  }
  return -60*xx/xy;
}

test('hall decays faster at the top, leaves the attack clear and stays stereo',()=>{
  for(const sampleRate of [44100,48000,96000]){
    const ir=hallResponse({sampleRate,createBuffer(n,length){
      const data=Array.from({length:n},()=>new Float32Array(length));
      return {getChannelData:c=>data[c]};
    }});
    const channels=[ir.getChannelData(0),ir.getChannelData(1)];
    const power=x=>x.reduce((s,v)=>s+v*v,0);
    for(const x of channels){
      assert.ok(x.findIndex(Boolean)>.008*sampleRate);
      assert.ok(power(x)>.95 && power(x)<1.07);
      assert.ok(power(x.slice(-sampleRate/4))<1e-5);
    }
    const cross=channels[0].reduce((s,v,i)=>s+v*channels[1][i],0);
    assert.ok(Math.abs(cross)<.06);
    const low=decay(channels,sampleRate,320), high=decay(channels,sampleRate,4800);
    assert.ok(low>2.3 && low<3.2, String(low));
    assert.ok(high>1.45 && high<1.85, String(high));
  }
});
