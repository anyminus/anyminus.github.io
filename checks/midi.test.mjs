import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMidi, MAX_MIDI_BYTES} from '../sandbox/violin/midi.mjs';

function smf(...tracks) {
  const chunks = tracks.flatMap(events => [
    77, 84, 114, 107, 0, 0, 0, events.length + 4, ...events, 0, 255, 47, 0
  ]);
  return Uint8Array.of(77, 84, 104, 100, 0, 0, 0, 6,
    0, tracks.length === 1 ? 0 : 1, 0, tracks.length, 0, 96, ...chunks).buffer;
}

test('format 0: running status, zero-velocity off, program and variable-length delta', () => {
  const file = smf([0, 0xc0, 40, 0, 0x90, 69, 127, 0x81, 64, 69, 0]);
  assert.deepEqual(parseMidi(file), [{
    name: 'Скрипка', notes: [{start: 0, duration: 1, midi: 69, velocity: 1}]
  }]);
});

test('format 1: global tempo map, including a change inside the note', () => {
  const file = smf([0, 255, 81, 3, 3, 208, 144, 96, 255, 81, 3, 15, 66, 64],
    [0, 255, 3, 4, 83, 111, 108, 111, 48, 0x91, 64, 100, 96, 0x81, 64, 0]);
  assert.deepEqual(parseMidi(file), [{
    name: 'Solo', notes: [{start: 0.125, duration: 0.625, midi: 64, velocity: 100 / 127}]
  }]);
});

test('separates channels, skips SysEx and percussion, pairs repeated keys in order', () => {
  const file = smf([0, 0xf0, 2, 1, 0xf7, 0, 0x99, 42, 20, 0, 0x90, 60, 10,
    24, 60, 20, 0, 0x91, 60, 30, 24, 0x89, 42, 0, 0, 0x80, 60, 0,
    48, 60, 0, 0, 0x81, 60, 0]);
  const parts = parseMidi(file);
  assert.deepEqual(parts.map(p => p.name), ['Дорожка 1 · канал 1', 'Дорожка 1 · канал 2']);
  assert.deepEqual(parts.map(p => p.notes.map(n => [n.start, n.duration])),
    [[[0, 0.25], [0.125, 0.375]], [[0.125, 0.375]]]);
});

test('invalid, empty, excessive and unsupported inputs produce clear errors', () => {
  assert.throws(() => parseMidi(smf([])), /мелодических/);
  assert.throws(() => parseMidi(smf([0, 0x90, 60, 90]).slice(0, -1)), /повреждён/);
  assert.throws(() => parseMidi(smf([0, 60, 90])), /повреждён/);
  assert.throws(() => parseMidi(smf([128, 128, 128, 128, 0])), /повреждён/);
  assert.throws(() => parseMidi(smf([0, 255, 81, 3, 0, 0, 0])), /повреждён/);
  assert.throws(() => parseMidi(smf([0, 255, 3, 100], [])), /повреждён/);
  assert.throws(() => parseMidi(new ArrayBuffer(MAX_MIDI_BYTES + 1)), /2 МБ/);
  const file = smf([]);
  new Uint8Array(file)[9] = 2;
  assert.throws(() => parseMidi(file), /типа 0 или 1/);
});
