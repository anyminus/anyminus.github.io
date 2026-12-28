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
