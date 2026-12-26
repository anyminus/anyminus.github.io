import test from 'node:test';
import assert from 'node:assert/strict';
import {createSound} from '../sandbox/violin/sound.mjs';

// Check Web Audio scheduling without a device. This is not an audio rendering test.
function context() {
  const sources = [], filters = [], gains = [], waves = [];
  const assign = function(value) { assert.ok(Number.isFinite(value)); this.value = value; };
  const param = () => ({value: 0, setTargetAtTime: assign, setValueAtTime: assign,
    linearRampToValueAtTime: assign, exponentialRampToValueAtTime: assign});
  const node = {connect: dest => dest, disconnect() {}};
  function source() {
    const s = {...node, frequency: param(), detune: param(), setPeriodicWave(w) {this.wave = w;},
      start(t) {this.from = t;}, stop(t) {this.to = t;}};
    sources.push(s);
    return s;
  }
  return {sources, filters, gains, waves, currentTime: 0, sampleRate: 48000, destination: {},
    createGain() {const g = {...node, gain: param()}; gains.push(g); return g;},
    createOscillator: source, createBufferSource: source,
    createPeriodicWave(re, im) {const w = [...re, ...im]; waves.push(w); return w;},
    createBuffer: (_, n) => ({getChannelData: () => new Float32Array(n)}),
    createConvolver: () => ({...node}),
    createBiquadFilter() {
      const f = {...node, frequency: param(), Q: param()};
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
