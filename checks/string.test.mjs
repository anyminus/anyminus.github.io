import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const binary = await readFile(new URL('../sandbox/violin/string.wasm', import.meta.url));
const { module, instance } = await WebAssembly.instantiate(binary);
const { stopRatio, displacement } = instance.exports;

test('WASM kernel is standalone and maps intervals to equal-tempered stops', () => {
  assert.deepEqual(WebAssembly.Module.imports(module), []);
  assert.equal(stopRatio(0), 0);
  assert.equal(stopRatio(12), .5);
  for (let s = -12; s <= 72; s += .125) {
    assert.ok(Math.abs(stopRatio(s) - (1 - 2 ** (-s / 12))) < 3e-7);
  }
});

test('string is fixed at both ends, periodic and bounded', () => {
  for (let i = 0; i <= 32; ++i) {
    const phase = i / 32;
    assert.equal(displacement(phase, 0, .25, .1), 0);
    assert.equal(displacement(phase, 1, .25, .1), 0);
    assert.equal(displacement(phase, .35, 0, .1), 0);
    assert.equal(displacement(phase, .35, 1, .1), 0);
    for (const contact of [.001, .13, .4, .5, .9, .999]) {
      for (const damping of [0, .33, 1]) {
        for (let j = 1; j < 32; ++j) {
          const x = j / 32;
          const y = displacement(phase, x, contact, damping);
          assert.ok(Math.abs(y) <= 1);
          assert.equal(displacement(phase + 1, x, contact, damping), y);
        }
      }
    }
  }
});

test('modal sum tracks a double-precision reference', () => {
  for (const c of [.03, .12, .85]) {
    for (const d of [0, .2, 1]) {
      for (const p of [.05, .32, .72]) {
        let sum = 0, scale = 0;
        const x = .39;
        for (let n = 1; n <= 12; ++n) {
          const w = Math.sin(Math.PI * n * c) / (n * n * (1 + d * (n * n - 1)));
          sum += w * Math.sin(n * Math.PI * x) * Math.sin(2 * n * Math.PI * p);
          scale += Math.abs(w);
        }
        assert.ok(Math.abs(displacement(p, x, c, d) - sum / scale) < 2e-6);
      }
    }
  }
});
