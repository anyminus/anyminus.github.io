import test from 'node:test';
import assert from 'node:assert/strict';
import {sendPrepared,classifyTransfer} from '../src/recordingIncident.mjs';
test('Telegram callback before failure event, cancellation, refusal, cleanup',async()=>{
 for(const error of ['USER_DECLINED','MESSAGE_SEND_FAILED','MESSAGE_EXPIRED','unexpected']){
  let listener;
  const sdk={onEvent:(_,fn)=>listener=fn,offEvent:()=>listener=null,shareMessage(id,cb){cb(false);listener({error})}};
  const result=sendPrepared(sdk,'id',new AbortController().signal);
  if(error==='USER_DECLINED')assert.equal(await result,false);
  else await assert.rejects(result,/send_failed|expired|telegram_error/);
  assert.equal(listener,null);
 }
});
test('native throw, unknown, success and network',async()=>{
 const signal=new AbortController().signal;
 await assert.rejects(sendPrepared({shareMessage(){throw Error()}},'id',signal),/native_exception/);
 for(const ok of [true,false])assert.equal(await sendPrepared({shareMessage:(_,cb)=>cb(ok)},'id',signal),ok?true:null);
 assert.equal(classifyTransfer({status:415}),'codec');
 assert.equal(classifyTransfer({status:0}),'network');
});

import {storyVideoPlan} from '../src/videoBudget.mjs';
test('long karaoke fits upload budget with audio and even dimensions',()=>{
 for(const seconds of [60,360,362,363,420,600,601,900]){
  const p=storyVideoPlan(seconds,719);
  assert.ok(p.videoBitrate>0&&p.audioBitrate>=96000);
  assert.equal(p.width%2,0);
  assert.ok((p.videoBitrate+p.audioBitrate)*seconds/8<30000000);
 }
 for(const seconds of [NaN,0,901])assert.throws(()=>storyVideoPlan(seconds,720));
});

import {androidCaptureRate} from '../src/videoBudget.mjs';
test('Android capture preserves short takes and budgets 15 minutes under the stop limit',()=>{
 assert.equal(androidCaptureRate(2800000,240),2800000);
 assert.ok((androidCaptureRate(2800000,900)+256000)*900/8<180*1024*1024);
 assert.equal(androidCaptureRate(500000,900),500000);
});

import {serverVideo} from '../src/serverVideo.mjs';
test('disabled bridge never receives media and cancellation clears the job',async()=>{
 const file=new File(['sample'],'video.webm',{type:'video/webm'}),events=[],controller=new AbortController();
 const disabled=async(q,data)=>{assert.equal(data,undefined);events.push(q.action);throw Error('disabled')};
 await assert.rejects(serverVideo(disabled,file,1000,'test',controller.signal,()=>{}),/disabled/);
 const enabled=async(q,data)=>{events.push(q.action);if(q.action==='part'){assert.equal(data.type,file.type);controller.abort()}return {id:'a'.repeat(32)}};
 await assert.rejects(serverVideo(enabled,file,1000,'test',controller.signal,()=>{}),{name:'AbortError'});
 assert.deepEqual(events,['begin','begin','part','cancel']);
});
test('bridge verifies MP4, transfers ordered parts and returns a separate file',async()=>{
 const file=new File([new Uint8Array(16*1024*1024+4)],'video.webm',{type:'video/webm'}),offsets=[];
 const call=async(q,data)=>{
  if(q.action==='begin')return {id:'b'.repeat(32)};
  if(q.action==='part')offsets.push([q.offset,data.size]);
  if(q.action==='result')return new Blob(['0000ftypisom0000'],{type:'video/mp4'});
 };
 const result=await serverVideo(call,file,1000,'test',new AbortController().signal,()=>{});
 assert.equal(result.type,'video/mp4');
 assert.deepEqual(offsets,[[0,16777216],[16777216,4]]);
 assert.equal(file.type,'video/webm');
});
