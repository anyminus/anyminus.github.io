import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoApi} from '../src/api.mjs';
test('retry posts only the failed job and its observed version',async()=>{
 const api=createDemoApi('https://example.org',async(url,init)=>{
  assert.equal(new URL(url).pathname,'/v1/lyrics-review/retry');
  assert.equal(init.method,'POST');
  assert.equal(init.headers.Authorization,'Bearer test');
  assert.deepEqual(JSON.parse(init.body),{id:'job',version:'12'});
  return Response.json({queued:true});
 });
 assert.equal((await api.lyricsReviewRetry('job','12','test')).queued,true);
});
