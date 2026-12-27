import test from 'node:test';
import assert from 'node:assert/strict';
import {hammerStrike,openStrings,struckStrings,upperBridge,phrasing} from '../sandbox/violin/piano-physics.mjs';
function context(sampleRate=48000){
  return {sampleRate,createBuffer(n,length,rate){
    const data=Array.from({length:n},()=>new Float32Array(length));
    return {getChannelData:c=>data[c],duration:length/rate,length,sampleRate:rate};
  }};
}
function amp(x,rate,hz){
  let a=0,b=0;
  for(let i=0;i<x.length;i++){
    const phase=i*2*Math.PI*hz/rate;
    a+=x[i]*Math.cos(phase);
    b+=x[i]*Math.sin(phase);
  }
  return Math.hypot(a,b);
}
const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length);

test('the hammer cannot pull the string and rebounds sooner on hard strikes',()=>{
  const soft=hammerStrike(24000,60,.25),hard=hammerStrike(24000,60,.85);
  for(const x of [soft,hard]){
    assert.ok(x.every(y=>Number.isFinite(y)&&y>=0));
    assert.equal(x.at(-1),0);
  }
  assert.ok(Math.max(...hard)>Math.max(...soft)*2);
  assert.ok(hard.findIndex(y=>y===0)<soft.findIndex(y=>y===0));
});

test('pedal response selects tuned strings, then dies away at common device rates',()=>{
  for(const rate of [44100,48000,96000]){
    const b=openStrings(context(rate)),x=b.getChannelData(0),y=b.getChannelData(1);
    assert.ok(x.every(Number.isFinite)&&y.every(Number.isFinite));
    assert.ok(x.some((s,i)=>s!==y[i]));
    assert.ok(amp(x,rate,440)>5*amp(x,rate,454));
    assert.ok(rms(x.slice(-rate/10))<.005*rms(x.slice(0,rate/10)));
  }
});

test('struck strings retain a tuned fundamental, bounded stereo attacks and quiet tails',()=>{
  const ctx=context();
  for(const key of [38,45,57,60,69,76,85]){
    const {buffer:b}=struckStrings(ctx,key,.65);
    const x=b.getChannelData(0),y=b.getChannelData(1),f=440*2**((key-69)/12);
    assert.ok(x.some((s,i)=>s!==y[i]));
    for(const channel of [x,y]){
      assert.ok(channel.every(v=>Number.isFinite(v)&&Math.abs(v)<.521));
      assert.ok(rms(channel.slice(0,5760))>.04);
      assert.ok(rms(channel.slice(-1000))<.01);
      assert.ok(amp(channel,b.sampleRate,f)>8*amp(channel,b.sampleRate,f*2**(1/12)));
    }
    const top=upperBridge(ctx,key).getChannelData(0);
    assert.ok(rms(top)>.01&&rms(top)<.2);
    assert.equal(Math.abs(top[0]),0);
    assert.equal(Math.abs(top.at(-1)),0);
    assert.ok(rms(top.slice(-500))<.001);
  }
});

test('chords lead with the bass, repedal before repeated keys or a new bass, and follow tempo',()=>{
  const score=[50,62,65].map(midi=>({start:0,duration:.4,midi}));
  score.push({start:.5,midi:62,duration:.3},{start:.6,midi:45,duration:.3});
  const [bass,middle,top]=score.map((_,i)=>phrasing(score,i,1));
  assert.ok(bass.offset<middle.offset&&middle.offset<top.offset&&top.offset<.015);
  assert.ok(top.gain>middle.gain);
  assert.ok(Math.abs(middle.limit-.126)<1e-8);
  assert.ok(Math.abs(top.limit-.226)<1e-8);
  assert.ok(Math.abs(phrasing(score,1,.5).limit-.226)<1e-8);
  assert.equal(phrasing(score,4,1).limit,.75);
});
