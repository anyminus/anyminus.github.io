import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBookmark} from '../sandbox/violin/original.mjs';

const note = (midi, start = 0) => ({start, duration: .15, midi, velocity: 1});

test('bookmark encodes numeric notes only and uses the manual key layout', () => {
  const link = makeBookmark({duration: 1, violin: [note(66, .5)], piano: [note(38)], title: 'UNTRUSTED'});
  assert.ok(link.startsWith('javascript:'));
  const source = decodeURIComponent(link.slice('javascript:'.length));
  assert.ok(source.includes("location.origin === 'https://www.tsingular.ru'"));
  assert.ok(source.includes("location.pathname === '/portfolio/violin/'"));
  assert.doesNotMatch(source, /UNTRUSTED|localStorage|fetch\(|eval\(|XMLHttpRequest|innerHTML/);
  const payload = source.match(/\)\("([A-Za-z0-9+/=]+)"\)$/)[1];
  assert.deepEqual([...Buffer.from(payload, 'base64')], [200,1,0,30,166,127,100,30,66,127]);
  const keys = source.match(/'([a-z0-9]{22})'\[note/)[1];
  assert.equal(keys[60 - 55], 'v');
  assert.equal(keys[66 - 55], 'm');
  assert.equal(keys[76 - 55], 'y');
});

test('unmapped keys and nonnumeric data are rejected', () => {
  for (const midi of [54, 77, 70.5, NaN, '60']) {
    assert.throws(() => makeBookmark({duration: 1, violin: [note(midi)], piano: []}));
  }
  assert.throws(() => makeBookmark({duration: Infinity, violin: [], piano: []}));
});
