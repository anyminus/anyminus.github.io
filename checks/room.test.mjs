import test from 'node:test';
import assert from 'node:assert/strict';
import {roomResponse} from '../sandbox/violin/room.mjs';
test('room has a clear direct window, distinct channels, bounded energy and a fading tail',()=>{
  const power=x=>x.reduce((a,y)=>a+y*y,0);
  for(const sampleRate of [44100,48000,96000])for(const part of ['violin','piano']){
    const ctx={sampleRate,createBuffer(n,length){
      const channels=Array.from({length:n},()=>new Float32Array(length));
      return {getChannelData:c=>channels[c]};
    }};
    const h=roomResponse(ctx,part),l=h.getChannelData(0),r=h.getChannelData(1);
    assert.notEqual(l.findIndex(Boolean),r.findIndex(Boolean));
    for(const a of [l,r]){
      assert.ok(a.findIndex(Boolean)>.008*sampleRate);
      assert.ok(power(a)>.5 && power(a)<1);
      assert.ok(power(a.slice(-sampleRate/4))<1e-5);
    }
    const cross=l.reduce((v,x,i)=>v+x*r[i],0);
    assert.ok(Math.abs(cross)<.06);
  }
});
