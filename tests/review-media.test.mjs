import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewMedia} from '../src/reviewMedia.mjs';

test('544679 ms review: progress, fresh buffers, revision and session isolation',async()=>{
 const draft={durationMs:544679,id:'test',version:0};
 let calls=0,checks=0,valid=true;
 const events=[];
 const media=async(_id,_token,_signal,progress)=>{
  calls++;
  progress(6536172,13072344);
  progress(13072344,13072344);
  return new Blob([new Uint8Array(13072344)]);
 };
 const load=createReviewMedia({lyricsQualityReviewInstrumental:media,lyricsQualityReviewAudio:media,lyricsQualityReview:async()=>++checks},()=>valid);
 const run=(token='a')=>load(draft,token,new AbortController().signal,x=>events.push(x));
 const pair=await run();
 assert.deepEqual(pair.map(b=>b.byteLength),[13072344,13072344]);
 assert.ok(events.some(x=>x.endsWith('100%')));
 structuredClone(pair,{transfer:pair});
 assert.equal((await run())[0].byteLength,13072344);
 assert.equal(calls,2);
 assert.equal(checks,2);
 await run('b');
 assert.equal(calls,4);
 valid=false;
 await assert.rejects(run('b'),/revision changed/);
 valid=true;
 await run('b');
 assert.equal(calls,6);
});
