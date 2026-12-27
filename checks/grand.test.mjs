import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrand} from '../sandbox/violin/grand.mjs';

// A synthetic stereo transient verifies trimming, channel balance and the
// Web Audio schedule without local audio files or a sound card.
function fixture(t, failures = false) {
  const rate = 8000;
  const calls = [], played = [], gains = [], filters = [];
  let current = 0, parallel = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url.href);
    const root = Number(url.pathname.split('/').at(-1).split('.')[0]);
    if (failures && root === 39) return {ok: false};
    if (failures && root === 42) throw Error('Offline');
    return {ok: true, arrayBuffer: async () => Uint8Array.of(root).buffer};
  });
  function createBuffer(numberOfChannels, length, sampleRate) {
    const channels = Array.from({length: numberOfChannels}, () => new Float32Array(length));
    return {length, sampleRate, numberOfChannels, duration: length / sampleRate,
      getChannelData: ch => channels[ch]};
  }
  const param = () => {
    const events = [];
    const add = (value, time) => {
      assert.ok(Number.isFinite(value) && Number.isFinite(time));
      assert.ok(time >= (events.at(-1)?.time ?? 0));
      events.push({value, time});
    };
    return {events, setValueAtTime: add, setTargetAtTime: add,
      linearRampToValueAtTime: add, exponentialRampToValueAtTime: add};
  };
  const node = {connect(dest) { this.dest = dest; return dest; }};
  const ctx = {
    sampleRate: rate, currentTime: 0, createBuffer,
    async decodeAudioData(bytes) {
      parallel = Math.max(parallel, ++current);
      await new Promise(resolve => setImmediate(resolve));
      current--;
      const root = new Uint8Array(bytes)[0];
      if (failures && root === 45) throw Error('Corrupt');
      const sound = createBuffer(2, rate * 8, rate);
      if (!failures || root !== 48) {
        sound.getChannelData(0).fill(.25, 400, 4000);
        sound.getChannelData(1).fill(-.125, 400, 4000);
      }
      return sound;
    },
    createGain() {const gain = param(); gains.push(gain.events); return {...node, gain};},
    createBufferSource() {return {...node, playbackRate: {}};},
    createBiquadFilter() {
      const frequency = param(); filters.push(frequency.events);
      return {...node, frequency, Q: {}};
    },
  };
  const bus = {current: {}};
  const grand = createGrand(ctx, () => bus.current, (source, start, end, offset) =>
    played.push({source, start, end, offset}));
  return {ctx, grand, calls, played, filters, gains, bus, parallel: () => parallel};
}

test('loads all 16 local minor-third roots with bounded parallelism and stereo memory', async t => {
  const {grand, calls, played, parallel} = fixture(t);
  assert.equal(grand.note({midi: 60}, 0, .5), false);
  assert.equal(await grand.ready, true);
  assert.equal(grand.count(), 16);
  assert.equal(parallel(), 4);
  assert.deepEqual(calls.sort(), Array.from({length:16}, (_,i) =>
    new URL('../sandbox/violin/grand/' + (39 + i*3) + '.mp3', import.meta.url).href));
  for (let midi = 38; midi <= 84; midi++) {
    assert.ok(grand.note({midi, velocity:.57}, 0, .2));
    const {source} = played.at(-1);
    assert.ok(Math.abs(Math.log2(source.playbackRate.value) * 12) < 1.001);
    assert.equal(source.buffer.duration, 3.75);
    assert.equal(source.buffer.getChannelData(0).findIndex(Boolean), 24);
    assert.equal(source.buffer.getChannelData(1)[24], -.125);
  }
});

test('velocity colors hammer attack, damper tail follows release and seeking respects elapsed time', async t => {
  const {ctx, grand, played, filters, gains, bus} = fixture(t);
  await grand.ready;
  grand.note({midi:61, velocity:.4}, 2, .25);
  bus.current = {};
  grand.note({midi:61, velocity:.85}, 2, .25);
  assert.ok(filters[1][0].value > filters[0][0].value);
  assert.ok(gains[1][1].value > gains[0][1].value);
  assert.ok(played[0].end > 2.25 && played[0].end < 2.7);
  assert.equal(gains[0].at(-1).value, 0);
  assert.notEqual(played[0].source.dest.dest.dest, bus.current);
  assert.equal(played[1].source.dest.dest.dest, bus.current);
  ctx.currentTime = 2.05;
  assert.ok(grand.note({midi:61}, 2, 1, .3));
  assert.ok(Math.abs(played[2].offset - .35 * 2 ** (1/12)) < 1e-8);
  assert.ok(grand.note({midi:61}, 3, 10));
  assert.ok(played.at(-1).end <= 3 + 3.75 / 2 ** (1/12));
});

test('missing, silent and corrupt files preserve the synth fallback for those notes only', async t => {
  const {grand, played} = fixture(t, true);
  assert.equal(await grand.ready, false);
  assert.equal(grand.count(), 12);
  for (const midi of [39,42,45,48,15,100]) assert.equal(grand.note({midi}, 0, .25), false);
  assert.equal(grand.note({midi:60, velocity:0}, 0, .5), false);
  assert.equal(grand.note({midi:60}, 0, .5, 10), false);
  assert.equal(played.length, 0);
  assert.equal(grand.note({midi:60}, 0, .5), true);
});

test('physical pedal extends key decay, caches strikes and never fetches the bank', t=>{
  const {grand,played,calls}=fixture(t);
  const key={mode:'physical',midi:60,velocity:.75};
  for(const pedal of [0,1])assert.ok(grand.note({...key,pedal},0,.5));
  assert.equal(played.length,4);
  assert.equal(played[0].source.buffer,played[2].source.buffer);
  assert.equal(played[1].source.buffer,played[3].source.buffer);
  assert.ok(played[0].end+.4<played[2].end);
  assert.equal(calls.length,0);
});

test('concert voice keeps working per key when the recording is unavailable',async t=>{
  const {grand,played}=fixture(t,true);
  await grand.ready;
  for(const midi of [39,60])assert.ok(grand.note({mode:'grand',midi},0,.3));
  assert.equal(played.length,4);
  assert.ok(played[0].source.buffer.duration<3);
  assert.equal(played[2].source.buffer.duration,3.75);
  assert.equal(played[3].end,.32);
  assert.ok(grand.note({mode:'grand',midi:60},1,.2,.12));
  assert.equal(played.length,5);
});
