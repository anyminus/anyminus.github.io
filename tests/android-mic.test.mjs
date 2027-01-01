import test from 'node:test';
import assert from 'node:assert/strict';
import {androidMicSignal} from '../src/androidMic.mjs';

for (const [name,signal,expected] of [
  ['quiet mic',[1e-8],true], ['warmup',[0,0,-0.01],true],
  ['digital silence',[],false], ['invalid samples',[NaN,Infinity],false],
  ['cancelled',[1],false]
]) test(name, async () => {
  let reads=0, detached=false;
  const analyser={getFloatTimeDomainData(buffer){buffer[0]=signal[reads++]??0}};
  const input={connect(node){assert.equal(node,analyser)},disconnect(node){assert.equal(node,analyser);detached=true}};
  let calls=0;
  assert.equal(await androidMicSignal({createAnalyser:()=>analyser},input,()=>name!=='cancelled'||calls++===0),expected);
  assert.equal(detached,true);
  assert.equal(reads,name==='cancelled'?0:expected?signal.length:20);
});
