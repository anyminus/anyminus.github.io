import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bars,measures,timeAt,tickAt,arrangement,changeAt} from '../sandbox/violin/score.mjs';
import {makeBookmark} from '../sandbox/violin/original.mjs';

const score=arrangement();
test('91 bars in 4/4 and tempo change halfway through measure 15',()=>{
  assert.equal(bars.length,79);
  assert.equal(measures.length,91);
  assert.ok(Math.abs(changeAt-58*60/94)<1e-8);
  assert.ok(Math.abs(score.duration-174.0362)<.001);
  for(let t=0;t<91*16;t++)assert.ok(Math.abs(tickAt(timeAt(t))-t)<1e-8);
  assert.equal(score.violin[0].start,timeAt(20));
  assert.equal(score.piano[0].start,0);
  for(const [i,b] of bars.entries()){
    assert.match(b,/^(?:[A-Z_a-z~][1-9])*$/);
    const total=Array.from(b.matchAll(/\d/g)).reduce((s,m)=>s+Number(m[0]),0);
    assert.ok(total<=16);
    if(bars[i+1]?.startsWith('~'))assert.equal(total,16);
  }
  for(const [i,bar] of measures.entries()){
    assert.ok(bar.length,'Missing accompaniment at measure '+(i+1));
    for(const [at,len,...pitches] of bar){
      assert.ok(at>=0 && len>0 && at+len<=16,'Invalid duration at measure '+(i+1));
      assert.ok(pitches.length>0);
    }
  }
});
test('events are ordered, playable, tied and stay within the timeline',()=>{
  for(const part of [score.violin,score.piano]){
    for(const [i,n] of part.entries()){
      assert.ok(n.start>=0 && n.duration>0 && n.start+n.duration<=score.duration+1e-6);
      assert.ok(Number.isInteger(n.midi)&&n.midi>=21&&n.midi<=108);
      assert.ok(n.velocity>0&&n.velocity<=1);
      if(i)assert.ok(n.start>=part[i-1].start);
      if(i&&part===score.violin)assert.ok(n.start>=part[i-1].start+part[i-1].duration-1e-6);
    }
  }
  assert.equal(score.violin[6].duration,timeAt(36)-timeAt(31));
  assert.ok(score.violin.at(-1).start<timeAt(79*16));
  assert.ok(score.piano.at(-1).start>=timeAt(90*16));
  assert.ok(makeBookmark(score).length<32000);
});
