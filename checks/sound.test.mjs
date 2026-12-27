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
    const s = {...node, frequency: param(), detune: param(), setPeriodicWave(w) {this.wave = w;},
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
    createBuffer: (_, n) => ({getChannelData: () => new Float32Array(n)}),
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

test('master soft ceiling preserves silence, low levels and headroom', () => {
  const ctx = context();
  createSound(ctx);
  const curve = ctx.guards[0].curve;
  assert.ok(curve[0] > -.96 && curve.at(-1) < .96);
  assert.equal(curve[1024], 0);
  assert.equal(curve[1536], .5);
  assert.ok(curve.every((v, i) => !i || v >= curve[i - 1]));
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
