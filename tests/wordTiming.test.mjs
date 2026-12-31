import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeStoredLyrics} from '../src/lyrics.mjs';
import {wordFill,wordPaint,withWordTiming} from '../src/wordTiming.mjs';
import {reviewDetail,reviewDecision} from '../src/lyrics-review.mjs';
import {readOnlyWordComparison,fullReviewDecision} from '../src/fullLyricsReview.mjs';
const words=[{text:'Раз,',startMs:100,endMs:300},{text:'два!',startMs:400,endMs:800}];
const first={text:'Раз,  два!',startMs:100,endMs:null,startOrigin:'aligned',words};
const second={text:'Ещё',startMs:850,endMs:null,startOrigin:'aligned'};
const data={state:'available',format:'LRC',timing:'line',timingOrigin:'aligned',source:'yandex',reviewRequired:true,modelRevision:'a'.repeat(40),sourceBaseHash:'b'.repeat(64),text:first.text+'\n'+second.text,lines:[first,second]};
test('aligned and source lyrics preserve exact text and optional measured words',()=>{
 for(const payload of [data,{...data,timingOrigin:'source',lines:[second,first].map(l=>({...l,startOrigin:'source'}))}]){
  const [a,b]=normalizeStoredLyrics(payload,1000).lines;
  assert.deepEqual(a.words,words);assert.equal(a.text,first.text);assert.deepEqual(b,{text:second.text,startMs:850,endMs:null});
 }
});
test('bad word metadata degrades locally without bypassing line validation',()=>{
 for(const w of [null,[],words.slice(1),...[{startMs:299},{endMs:851},{text:'два'},{startMs:400.5},{endMs:400}].map(delta=>[words[0],{...words[1],...delta}])]){
  const lines=normalizeStoredLyrics({...data,lines:[{...first,words:w},{...second,words:[{text:'Ещё',startMs:850,endMs:1000}]}]},1000).lines;
  assert.equal(lines[0].words,undefined);assert.equal(lines[1].words.length,1);
 }
 assert.equal(normalizeStoredLyrics({...data,text:'wrong'},1000).state,'transient_error');
 assert.equal(withWordTiming(first,words,NaN),first);
});
test('word progress follows playback through gaps and backward seeks',()=>{
 assert.deepEqual([0,200,350,600,900,100].map(ms=>words.map(w=>wordFill(w,ms))),[[0,0],[.5,0],[1,0],[1,.5],[1,1],[0,0]]);
});
test('normal wave changes with media time; reduced motion uses static whole words',()=>{
 const p=ms=>wordPaint(words[0],ms,true);
 assert.deepEqual(p(120),p(250));assert.equal(p(120).position,'');assert.equal(p(99).state,'pending');assert.equal(p(100).state,'filled');
 assert.notEqual(wordPaint(words[0],120).position,wordPaint(words[0],250).position);
 assert.deepEqual(wordPaint(words[0],120),wordPaint(words[0],120));
 assert.equal(wordPaint(words[0],301).state,'filled');assert.equal(wordPaint(words[0],99).state,'pending');
});
test('word timing uses exact Unicode token identity',()=>{
 const line={text:'А\u0301  👩‍🔬',startMs:100,endMs:null};
 const timing=[{text:'А\u0301',startMs:100,endMs:200},{text:'👩‍🔬',startMs:200,endMs:300}];
 assert.deepEqual(withWordTiming(line,timing,300).words,timing);
 assert.equal(withWordTiming(line,[{...timing[0],text:'Á'},timing[1]],300),line);
});
test('owner comparison preserves measured intervals and cannot publish or rework',()=>{
 const id='c62c26d6-8287-4a43-9954-92f42ac098c8';
 const sample={id,version:0,durationMs:1000,canPublish:false,canRework:false,draft:[first,second],existing:[{text:first.text,startMs:150},second],
  kind:'full',ownerReviewRequired:true,trackId:'101',pairId:'c62c26d6-8287-4a43-9954-92f42ac098c9',title:'Fictional test',artist:'Fixture',resultSha:'a'.repeat(64),sourceSha:'b'.repeat(64),vocalsSha:'c'.repeat(64)};
 const review=reviewDetail(sample,id);assert.deepEqual(review.draft[0].words,words);assert.equal(review.existing[0].words,undefined);
 assert.throws(()=>reviewDecision(review,'publish'));
 const {detail}=readOnlyWordComparison(sample);
 assert.throws(()=>fullReviewDecision(detail,'publish'));assert.throws(()=>fullReviewDecision(detail,'rework','no'));
 assert.throws(()=>readOnlyWordComparison({...sample,canPublish:true}));
 assert.throws(()=>readOnlyWordComparison({...sample,existing:[{text:'Different',startMs:150},second]}));
 assert.throws(()=>readOnlyWordComparison({...sample,ownerReviewRequired:false}));
});
