import test from 'node:test';
import assert from 'node:assert/strict';
import {subscribeLyrics,incrementalLyrics,allowRequestedExternal,requestLyricsFields} from '../src/listLyrics.ts';
test('growing list retains first subscription and requires admission',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const opened=[],closed=[];
 const group=incrementalLyrics(ids=>{opened.push(ids);return ()=>closed.push(ids)});
 group.add(['1']);t.mock.timers.tick(40);
 group.add(['1','2']);group.add(['3']);t.mock.timers.tick(500);
 assert.deepEqual(opened,[['1'],['2','3']]);assert.equal(closed.length,0);
 group.stop();assert.deepEqual(closed,opened);
 for(const eligible of [true,false,undefined]){
  const result={state:'found',eligible};
  assert.equal(allowRequestedExternal(requestLyricsFields(result),result),eligible===true);
 }
});

test('retry does not consume the final result',async t=>{
 const original=globalThis.WebSocket;
 let ws;
 globalThis.WebSocket=class{constructor(){ws=this}close(){}};
 const received=[];
 const stop=subscribeLyrics(['5'],'https://example.test',async()=>'ticket',(_,state)=>received.push(state),()=>received.push('retry'));
 try{
  await new Promise(resolve=>setTimeout(resolve,15));
  for(const type of ['lyrics.retry','lyrics.status'])ws.onmessage({data:JSON.stringify({type,trackId:'5',state:'found',eligible:true})});
  assert.deepEqual(received,['retry','found']);
 }finally{stop();globalThis.WebSocket=original}
});

test('slow socket keeps one ticket, reports delay and still accepts a late result',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const original=globalThis.WebSocket;
 const tickets=[],events=[];
 let ws;
 globalThis.WebSocket=class{readyState=1;constructor(){ws=this}send(){}close(){this.onclose?.()}};
 const stop=subscribeLyrics(['5','6'],'https://example.test',async ids=>{tickets.push(ids);return 'ticket'},id=>events.push(id),id=>events.push('retry'+id),ids=>events.push(ids));
 const found=id=>ws.onmessage({data:JSON.stringify({type:'lyrics.status',trackId:id,state:'found',eligible:true})});
 try{
  t.mock.timers.tick(1);await Promise.resolve();found('5');
  t.mock.timers.tick(32000);t.mock.timers.tick(3000);await Promise.resolve();
  assert.deepEqual(tickets,[['5','6']]);
  t.mock.timers.tick(40000);found('6');
  assert.deepEqual(events,['5',['6'],'6']);
 }finally{stop();globalThis.WebSocket=original}
});

import {needsListLookup} from '../src/listLyrics.ts';
test('navigation reuses confirmed results while the request inbox can refresh',()=>{
 for(const state of ['found','not_found','TEXT','LRC']){
  assert.equal(needsListLookup({state},false),false);
  assert.equal(needsListLookup({state},true),true);
 }
 assert.equal(needsListLookup(undefined,false),true);
});

import {playlistResult,freshResult} from '../src/listLyrics.ts';
test('exact playlist result skips lookup, keeps admission separate and expires',()=>{
 const row={providerTrackId:'51789478',providerLyricsFormat:'NONE',externalLyricsTextFound:true,externalLyricsEligible:true};
 assert.equal(playlistResult(row,'560468'),undefined);
 assert.equal(playlistResult({...row,externalLyricsTextFound:undefined},row.providerTrackId),undefined);
 const result=playlistResult(row,row.providerTrackId);
 assert.equal(needsListLookup(result,false),false);
 assert.equal(requestLyricsFields(result).externalLyricsEligible,true);
 assert.equal(playlistResult({...row,externalLyricsTextFound:false},row.providerTrackId).eligible,false);
 assert.equal(freshResult({...result,checkedAt:Date.now()-300001}),undefined);
});
test('pongs cannot indefinitely stall unresolved rows',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout','setInterval']});
 const original=globalThis.WebSocket,tickets=[];let ws;
 globalThis.WebSocket=class{readyState=1;constructor(){ws=this}send(){this.onmessage({data:'pong'})}close(){this.onclose?.()}};
 const stop=subscribeLyrics(['5','6'],'https://example.test',async ids=>{tickets.push(ids);return 'ticket'},()=>{});
 try{
  t.mock.timers.tick(1);await Promise.resolve();
  ws.onmessage({data:JSON.stringify({type:'lyrics.status',trackId:'5',state:'TEXT'})});
  for(let i=0;i<17;i++){t.mock.timers.tick(10000);await Promise.resolve()}
  assert.deepEqual(tickets,[['5','6'],['6']]);
 }finally{stop();globalThis.WebSocket=original}
});

import {withListResult,hideMissingSong} from '../src/listLyrics.ts';
test('exact discovery results work across search, artist and favorites',()=>{
 const t={providerTrackId:'51789478',providerLyricsFormat:'NONE'};
 const raw={...t,karaokeStatus:{state:'unknown'},externalLyricsTextFound:false,externalLyricsEligible:false};
 const missing=withListResult(t,[raw]);
 const found=withListResult(t,[{...raw,externalLyricsTextFound:true,externalLyricsEligible:true}]);
 for(const page of ['artist','search','favorites']){
  assert.equal(hideMissingSong(page,true,missing),true);
  assert.equal(hideMissingSong(page,true,found),false);
  assert.equal(hideMissingSong(page,true,{...missing,pairOperationId:'ready'}),false);
  assert.equal(hideMissingSong(page,false,t),false);
 }
 assert.equal(needsListLookup(found.playlistResult,false),false);
 assert.equal(needsListLookup(missing.playlistResult,false),false);
 assert.equal(withListResult(t,[{...raw,providerTrackId:'560468'}]),t);
 assert.equal(withListResult(t,[raw,raw]),t);
});
