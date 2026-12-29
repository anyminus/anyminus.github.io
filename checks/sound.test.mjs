import test from 'node:test';
import assert from 'node:assert/strict';
import {createSound} from '../sandbox/violin/sound.mjs';

// Check Web Audio scheduling without a device. This is not an audio rendering test.
function context() {
  const sources = [], filters = [], gains = [], waves = [], delays = [], guards = [];
  const assign = function(value, time, constant) {
    assert.ok(Number.isFinite(value) && Number.isFinite(time));
    this.value = value;
    this.events.push({value, time, constant});
  };
  const param = () => ({events: [], value: 0, setTargetAtTime: assign, setValueAtTime: assign,
    linearRampToValueAtTime: assign, exponentialRampToValueAtTime: assign});
  const node = {connect: dest => dest, disconnect() {}};
  function source() {
    const s = {...node, frequency: param(), detune: param(), playbackRate: param(), setPeriodicWave(w) {this.wave = w;},
      start(t, offset) {this.from = t; this.offset = offset;}, stop(t) {this.to = t;}};
    sources.push(s);
    return s;
  }
  return {sources, filters, gains, waves, delays, guards, currentTime: 0, sampleRate: 48000, destination: {},
    createGain() {const g = {...node, gain: param()}; gains.push(g); return g;},
    createDelay() {const d = {...node, delayTime: param()}; delays.push(d); return d;},
    createWaveShaper() {const g = {...node}; guards.push(g); return g;},
    createOscillator: source, createBufferSource: source,
    createPeriodicWave(re, im) {const w = [...re, ...im]; waves.push(w); return w;},
    createBuffer(numberOfChannels,length,sampleRate) {
      const data=Array.from({length:numberOfChannels},()=>new Float32Array(length));
      return {getChannelData:c=>data[c],duration:length/sampleRate,length,sampleRate,numberOfChannels};
    },
    createConvolver: () => ({...node}),
    createBiquadFilter() {
      const f = {...node, frequency: param(), Q: param(), gain: param(), detune: param()};
      filters.push(f);
      return f;
    },
    createDynamicsCompressor: () => ({...node, threshold: param(), ratio: param(),
      knee: param(), attack: param(), release: param()})};
}

test('separate faders, resonance Q, cancellation and immediate restart', () => {
  const ctx = context(), audio = createSound(ctx);
  audio.schedule('violin', 69, 0, 1, .7);
  audio.schedule('piano', 69, 2, 1, .5);
  const controls = [.9, .32, .3].map(level => ctx.gains.find(g => g.gain.value === level));
  audio.setMix(0, .75, .12);
  assert.deepEqual(controls.map(g => g.gain.value), [0, .75, .12]);
  const modes = ctx.filters.filter(f => f.type === 'bandpass' && f.Q.value === 45);
  assert.deepEqual(modes.map(f => f.frequency.value), [251, 385, 448, 540]);
  audio.setVarnish(false);
  assert.ok(modes.every(f => f.Q.value === 63));
  ctx.currentTime = .25;
  audio.stop();
  assert.deepEqual(ctx.sources.map(s => s.to), [.262, .262, .262, .25, .25]);
  audio.schedule('piano', 69, .25, .001);
  assert.ok(ctx.sources.at(-1).to > .25);
  audio.stop();
  audio.stop();
});

test('bow position changes the bridge reflection and held timbre without restarting notes', () => {
  const ctx = context(), audio = createSound(ctx);
  audio.setBow(.1, 50);
  audio.schedule('violin', 69, 0, 1);
  const delay = ctx.delays[0].delayTime;
  assert.ok(Math.abs(delay.value - 50 / (328 * 440)) < 1e-9);
  const color = ctx.filters.find(f => f.type === 'lowpass' && f.frequency.value > 100);
  const first = color.frequency.value;
  ctx.currentTime = .14;
  audio.setBow(2, 10);
  assert.equal(ctx.sources.length, 3);
  assert.deepEqual(delay.events.at(-1), {value: 10 / (328 * 440), time: .14, constant: .014});
  assert.ok(color.frequency.value > first);
  audio.setBow(4, -3);
  assert.equal(delay.events.length, 1);
  audio.setBow(.7, 30);
  audio.schedule('violin', 69, 1, 1, .8, 62);
  assert.ok(ctx.delays[1].delayTime.value > delay.value);
  ctx.sources[0].onended();
  audio.setBow(.9, 17);
  assert.equal(delay.events.length, 2);
  const held = ctx.delays[1].delayTime;
  audio.stop();
  audio.setBow(.6, 15);
  assert.equal(held.events.length, 1);
});

test('short and open strokes have no finger vibrato, sustained strokes vary and tails are bounded', () => {
  const vibrato = (midi, duration) => {
    const ctx = context(), audio = createSound(ctx);
    audio.schedule('violin', midi, 0, duration);
    const depth = ctx.gains.find(g => g.gain.events.length === 3).gain.events;
    assert.ok(depth[0].time < depth[1].time && depth[1].time < depth[2].time);
    assert.equal(depth[2].time, duration);
    assert.ok(ctx.sources.every(s => s.to <= duration + .1));
    return depth[1].value;
  };
  assert.equal(vibrato(69, 1), 0);
  assert.equal(vibrato(70, .07), 0);
  assert.ok(vibrato(70, 1) > 12);
  const ctx = context(), audio = createSound(ctx);
  audio.schedule('violin', 70, 0, 1);
  audio.schedule('violin', 70, 1, 1);
  assert.notEqual(ctx.sources[2].offset, ctx.sources[5].offset);
  assert.notEqual(ctx.sources[1].frequency.value, ctx.sources[4].frequency.value);
});

test('bow roll and speed change a held note without retuning or replacing it', () => {
  const ctx = context(), audio = createSound(ctx);
  audio.schedule('violin',69,0,5,.75,69);
  const shelf = ctx.filters.find(f=>f.type==='highshelf' && f.frequency.value===3350);
  const hz = ctx.sources[0].frequency.value;
  audio.setBow(.7,30,.1,0);
  const dark = shelf.gain.value;
  const levels = ctx.gains.map(g=>g.gain.value);
  audio.setBow(.7,30,.7,35);
  assert.ok(shelf.gain.value > dark+3);
  assert.equal(ctx.sources.length,3);
  assert.equal(ctx.sources[0].frequency.value,hz);
  assert.ok(ctx.gains.some((g,i)=>g.gain.value>levels[i]));
});

test('master soft ceiling preserves silence, low levels and headroom', () => {
  const ctx = context();
  createSound(ctx);
  const curve = ctx.guards[0].curve;
  assert.ok(curve[0] > -.96 && curve.at(-1) < .96);
  assert.equal(curve[1024], 0);
  assert.equal(curve[1536], .5);
  assert.ok(curve.every((v, i) => !i || v >= curve[i - 1]));
});

test('local arco bank, pitch compensation, live timbre and manual vibrato', async t => {
  const ctx = context(), paths = [];
  ctx.decodeAudioData = async () => ({duration: 3.6});
  t.mock.method(globalThis, 'fetch', async url => {
    paths.push(url.href);
    return {ok: true, arrayBuffer: async () => new ArrayBuffer(32)};
  });
  const sound = createSound(ctx);
  assert.equal(await sound.ready, true);
  assert.equal(sound.hasSamples(), true);
  await sound.grandReady;
  assert.deepEqual(paths.filter(url => url.includes('/arco/')), [55,57,60,64,67,69,72,76].map(root =>
    new URL('../sandbox/violin/arco/' + root + '.wav', import.meta.url).href));
  sound.schedule('violin', 70, 0, 15, .8, 69);
  const note = ctx.sources.find(s => s.loopEnd === 3.4);
  assert.ok(note.loop && note.loopStart === 1.4);
  assert.ok(Math.abs(note.playbackRate.value - 2 ** (.83 / 12)) < 1e-9);
  const arco = ctx.gains.find(g => g.gain.value === 4.55).gain;
  const model = ctx.gains.find(g => g.gain.value === 0 && !g.gain.events.length).gain;
  sound.setTone('model');
  assert.equal(arco.value, 0);
  assert.equal(model.value, 1);
  sound.setTone('studio');
  assert.ok(arco.value > 0);
  sound.setSpace('player', .9, false);
  assert.equal(arco.value, 0);
  const treble = ctx.filters.find(f => f.type === 'highshelf').gain;
  const middle = treble.value;
  sound.setSpace('bridge', .9, true);
  assert.ok(treble.value > middle);
  assert.ok(arco.value > 0);
  sound.setSpace('hall', 0, true);
  assert.ok(treble.value < middle);
  assert.ok(ctx.gains.some(g => g.gain.events.at(-1)?.constant === .008 && !g.gain.value));
  assert.equal(ctx.sources.length, 4);
  sound.stop();
  assert.equal(note.to, 0);
});

test('missing, broken or short arco files do not prevent model playback', async t => {
  const ctx = context();
  ctx.decodeAudioData = async () => ({duration: 2.2});
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/55.wav')) throw Error('offline');
    return {ok: !url.pathname.endsWith('/57.wav'), arrayBuffer: async () => new ArrayBuffer(32)};
  });
  const audio = createSound(ctx);
  assert.equal(await audio.ready, false);
  assert.equal(audio.hasSamples(), false);
  for (const midi of [55,57,60]) audio.schedule('violin', midi, 0, .5);
  assert.equal(ctx.waves.length, 3);
  assert.ok(!ctx.sources.some(s => s.loopEnd));
});

test('both instruments use bounded, equal-power wave tables with no DC', () => {
  const ctx = context(), audio = createSound(ctx);
  for (let midi = 55; midi <= 98; midi++) audio.schedule('violin', midi, 0, .3);
  audio.schedule('piano', 60, 0, .3);
  assert.equal(ctx.waves.length, 45);
  for (const w of ctx.waves) {
    assert.equal(w[0], 0);
    assert.equal(w[w.length / 2], 0);
    assert.ok(Math.abs(Math.hypot(...w) - 1) < 1e-6);
    const n = w.length / 2;
    for (let i = 0; i < 512; i++) {
      const angle = i * Math.PI / 256;
      let value = 0;
      for (let k = 1; k < n; k++) {
        value += w[k] * Math.cos(angle * k) + w[n + k] * Math.sin(angle * k);
      }
      assert.ok(Math.abs(value) * .2 < .8);
    }
  }
});

test('v5 and v4 comparison restores the earlier direct signal and reflections', async t=>{
  const ctx=context(), rooms=[], pans=[];
  ctx.decodeAudioData=async()=>({duration:3.6});
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}));
  const convolver=ctx.createConvolver;
  ctx.createConvolver=()=>{const r=convolver();rooms.push(r);return r};
  ctx.createStereoPanner=()=>{const p={...convolver(),pan:{}};pans.push(p);return p};
  const audio=createSound(ctx);
  await Promise.all([audio.ready,audio.grandReady]);
  audio.schedule('violin',64,0,1);
  assert.notEqual(rooms[0].buffer,rooms[1].buffer);
  assert.ok(pans[0].pan.value<0 && pans[1].pan.value>0);
  assert.equal(ctx.guards[1].oversample,'2x');
  assert.ok(!ctx.gains.some(g=>g.gain.value===.245));
  audio.stop();
  audio.setTone('legacy');
  audio.schedule('violin',64,1,1);
  assert.equal(rooms[2].buffer,rooms[3].buffer);
  assert.ok(ctx.gains.some(g=>g.gain.value===.245));
  assert.ok(ctx.gains.some(g=>g.gain.value===4.87));
});

test('echo times and model output survive a seek without playing a sample',()=>{
 const ctx=context();
 ctx.createStereoPanner=()=>({...ctx.createConvolver(),pan:{}});
 const audio=createSound(ctx);
 audio.setTone('bow');
 audio.setEcho(.15,180,.5);
 audio.schedule('violin',69,0,.4);
 assert.ok(ctx.sources[0].buffer && !ctx.sources[0].wave);
 assert.deepEqual(ctx.delays.slice(0,3).map(d=>Math.round(d.delayTime.value*1000)),[180,360,540]);
 audio.setEcho(0,350,0);
 assert.equal(ctx.delays[1].delayTime.value,.7);
 audio.stop();
 audio.schedule('violin',69,.6,.4);
 assert.equal(ctx.delays[4].delayTime.value,.35);
});

test('concert direct width can be collapsed and reopened independently of reverb',()=>{
 const ctx=context(),audio=createSound(ctx);
 audio.setTone('concert');
 audio.schedule('violin',69,0,.4);
 const centre=ctx.gains.find(g=>Math.abs(g.gain.value-Math.sqrt(.19))<1e-6);
 audio.setWidth(0);
 assert.equal(centre.gain.value,1);
 audio.setWidth(.9);
 assert.ok(centre.gain.value<.45);
 audio.setSpace('bridge');
 assert.ok(centre.gain.value>.99);
 audio.setAir(.4);
 assert.ok(Math.abs(ctx.filters.find(f=>f.frequency.value===6100).gain.value-2.4)<.001);
});

test('hall keeps the room on bow lift, but seek cuts the tail and restores input',()=>{
  const ctx=context(),audio=createSound(ctx);
  audio.setTone('hall');
  audio.setMix(.9,.32,.46);
  audio.schedule('violin',67,0,15,.8,62);
  ctx.currentTime=.5;
  audio.release();
  assert.ok(ctx.sources.every(source=>source.to===.62));
  // Releasing the bow leaves the independent piano dampers and room active.
  assert.equal(ctx.gains.filter(g=>g.gain.events.at(-1)?.constant===.016).length,1);
  assert.ok(!ctx.gains.some(g=>g.gain.events.at(-1)?.time===.512));
  audio.stop();
  assert.ok(ctx.gains.some(g=>g.gain.events.at(-1)?.time===.512));
  audio.schedule('violin',67,.6,.4);
  audio.setMix(.9,.32,1);
  assert.ok(ctx.gains.some(g=>g.gain.value===1.49));
  audio.setMix(.9,.32,0);
  assert.equal(ctx.gains.filter(g=>g.gain.events.at(-1)?.constant===.009 && g.gain.value===0).length,2);
});

test('hall links adjacent steps only, honours seek and keeps the v7 comparison separate',async t=>{
  const ctx=context();
  ctx.decodeAudioData=async()=>({duration:3.6});
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}));
  const audio=createSound(ctx);
  await Promise.all([audio.ready,audio.grandReady]);
  audio.setTone('hall');
  for(const [note,start,offset] of [[62,0,0],[64,.21,0],[66,.8,0],[67,1,.6]])
    audio.schedule('violin',note,start,.2,.75,undefined,offset);
  const samples=ctx.sources.filter(s=>s.loopEnd===3.4);
  assert.deepEqual(samples.map(s=>s.detune.events.length),[0,2,0,0]);
  assert.ok(samples[1].detune.events[0].value<0);
  assert.equal(samples[1].detune.events[1].value,0);
  assert.ok(Math.abs(samples[3].offset-.6*samples[3].playbackRate.value)<1e-6);
  audio.stop();
  audio.setTone('concert');
  audio.schedule('violin',69,2,.2);
  audio.setMix(.9,.32,1);
  assert.ok(!ctx.gains.some(g=>g.gain.value===1.49));
});

test('physical duet fetches no audio, seeks past the hammer and preserves piano tails until stop',t=>{
  const ctx=context(),requests=[];
  ctx.decodeAudioData=async()=>({duration:3.6});
  t.mock.method(globalThis,'fetch',async url=>{requests.push(url);return {ok:false}});
  const audio=createSound(ctx);
  audio.setTone('bow10');
  audio.setPiano('physical',.7,.5);
  audio.prepare();
  ctx.currentTime=2.05;
  audio.schedule('piano',60,2,1,.6,undefined,.3);
  assert.equal(ctx.sources.length,1);
  const key=ctx.sources[0],end=key.to;
  assert.ok(Math.abs(key.offset-.35)<1e-7);
  assert.equal(key.from,2.05);
  assert.ok(end>3.25);
  audio.schedule('piano',60,2,1,.6,undefined,4);
  audio.schedule('piano',60,1,.2,.6);
  assert.equal(ctx.sources.length,1);
  audio.schedule('violin',69,2.1,.5);
  assert.deepEqual(requests,[]);
  ctx.currentTime=3;
  audio.release();
  assert.equal(key.to,end);
  audio.stop();
  assert.equal(key.to,3.012);
});

import {hallTrim} from '../sandbox/violin/hall.mjs?v=8';
test('hybrid keeps v9 and softened hall at independent levels', async t => {
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}));
  for(const [mode,bow,hall] of [['hybrid',.78,.40],['mix22',.78,.22],['mix38',.62,.38]]){
    const ctx=context();
    ctx.decodeAudioData=async()=>({duration:3.6});
    const audio=createSound(ctx);
    await audio.ready;
    audio.setTone(mode);
    audio.setPiano('grand');
    audio.schedule('violin',69,0,.4);
    assert.ok(ctx.sources[0].buffer);
    assert.equal(ctx.sources.filter(s=>s.loopEnd===3.4).length,1);
    assert.ok(ctx.filters.some(f=>f.type==='lowpass' && f.frequency.value===3400));
    for(const value of [bow,4.55*hallTrim(69)*hall])
      assert.ok(ctx.gains.some(g=>g.gain.value===value));
    audio.stop();
  }
});
