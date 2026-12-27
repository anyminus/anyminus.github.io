import test from 'node:test';
import assert from 'node:assert/strict';
import {partials,contours} from '../sandbox/violin/timbre.mjs';
test('spectral correction follows overtones and limits boosts',()=>{
 const x=Float32Array.from({length:24000},(_,i)=>Math.sin(i*2*Math.PI*440/48000)+.15*Math.sin(i*2*Math.PI*2640/48000));
 const p=partials(x,48000,440,12);
 assert.ok(p[0]>.96&&p[5]>.12&&p[5]<.18);
 const bands=contours(p,[83,100,92,36,48,99,15,7,11,7,12,16,1],440);
 assert.ok(bands.some(b=>b.hz===2640&&b.gain>0));
 assert.ok(bands.every(b=>b.gain>=-6&&b.gain<=7));
});
