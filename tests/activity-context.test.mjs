import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedOrigin,listId,searchIdForSession,songOrigin} from '../src/activityContext.mjs';
test('song source retains public IDs and drops names and snapshot payloads',()=>{
 const uuid='12345678-1234-4234-8234-123456789012';
 assert.equal(listId('public-'+uuid),uuid);
 assert.equal(listId('external-ym-42-9'),'ym-42-9');
 assert.equal(listId('private name'),null);
 assert.equal(songOrigin({page:'search',id:''},uuid),'search:'+uuid);
 assert.equal(songOrigin({page:'search',id:''},'secret'),'search');
 assert.equal(songOrigin({page:'artist',id:'name',author_id:'42'}),'artist:42');
 assert.equal(songOrigin({page:'shared-playlist',id:'secret'}),'shared-playlist');
 assert.equal(songOrigin({page:'collection',id:'external-ym-42-9'}),'collection:ym-42-9');
});
test('reject arbitrary source data and signed snapshots',()=>{
 assert.equal(checkedOrigin('search:secret data'),'unknown');
 assert.equal(checkedOrigin('external:https://example.com'),'unknown');
 assert.equal(checkedOrigin('artist:42'),'artist:42');
 assert.equal(checkedOrigin('search:12345678-1234-4234-8234-123456789012'),'search:12345678-1234-4234-8234-123456789012');
});

import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {runInNewContext} from 'node:vm';
import {journeyRoute} from '../src/journeyRoute.mjs';

test('granular activity stays off until explicit consent, and stops on revocation',async()=>{
 const source=readFileSync(new URL('../src/analytics.ts',import.meta.url),'utf8');
 const js=stripTypeScriptTypes(source).replace(/^import .*$/gm,'').replace(/^export /gm,'');
 const personal=[],aggregate=[],listeners={}; let allowed=false;
 const context={Element:class{},document:{addEventListener(){},removeEventListener(){}},window:{addEventListener(key,fn){listeners[key]=fn},removeEventListener(){}},location:{hostname:'anyminus.github.io'},navigator:{language:'ru',userAgent:'Synthetic'},crypto,AbortSignal,listId,checkedOrigin,journeyRoute,
  setTimeout(){return 1},clearTimeout(){},useRef:initial=>({current:initial}),useEffect:fn=>fn(),
  api:{auth:async()=>({accessToken:'guest'}),productConsent:async()=>({journeyEnabled:allowed}),productJourney:async(batch,token)=>{assert.equal(token,'synthetic-account');personal.push(...batch);return {accepted:true}},shortcutAnalytics:async(batch,token)=>{assert.equal(token,'guest');aggregate.push(...batch)}}};
 const run=script=>runInNewContext(script,context);
 await run(js+"\nsetAnalyticsTokenProvider(()=> 'synthetic-account');useJourneyContext('synthetic-account',{page:'home',id:''});enqueueJourney('favorite_add','123');songAction('track_selected','123','search:secret');flushJourney()");
 assert.equal(personal.length,0);
 allowed=true;await listeners['anyminus:visit-consent-changed']();
 await run("songAction('track_selected','123','search:secret');listAction('list_favorite_add','arbitrary name');enqueueJourney('video_saved','123');flushJourney()");
 assert.equal(personal.some(x=>x.kind==='track_selected'&&x.origin==='unknown'),true);
 assert.equal(personal.some(x=>x.kind==='video_saved'&&x.trackId==='123'),true);
 assert.equal(personal.some(x=>x.kind==='list_favorite_add'),false);
 const beforeRefresh=personal.length;
 await listeners['anyminus:visit-consent-changed']();await run('flushJourney()');
 assert.equal(personal.length,beforeRefresh,'same consent and current screen must not create duplicates');
 allowed=false;await listeners['anyminus:visit-consent-changed']();
 const n=personal.length;
 await run("enqueueJourney('video_telegram_sent','123');flushJourney()");
 assert.equal(personal.length,n);
 await run("flushShortcuts()");
 assert.ok(aggregate.length>0);
 for(const item of aggregate)assert.deepEqual(Object.keys(item).sort(),['eventId','kind','placement']);
});

test('already vetoed nonmusic never enters deferred lyrics calls; metadata veto never publishes a hint',async()=>{
 const catalog=readFileSync(new URL('../src/catalog.ts',import.meta.url),'utf8');
 const body=catalog.slice(catalog.indexOf('export async function enrichDeferredSearch'),catalog.indexOf('export function isTrackId'));
 const calls=[],hints=[];
 const context={AbortSignal,Date,Map,Array,deferredFormats:new Map(),api:{metadata:async id=>{calls.push(id);return {providerTrackId:id,playbackBlockedReason:id==='2'?'non_music':null,providerLyricsFormat:'NONE'}},auth:async()=>({accessToken:'synthetic'})},providerLyricsHint:m=>m.providerLyricsFormat,tracks:[{providerTrackId:'1',playbackBlockedReason:'non_music'},{providerTrackId:'2',durationMs:100},{providerTrackId:'3',durationMs:100}],signal:new AbortController().signal,publish:(id,fmt)=>hints.push([id,fmt])};
 await runInNewContext(stripTypeScriptTypes(body).replace(/^export /,'')+'\nenrichDeferredSearch(tracks,signal,()=> "synthetic",publish)',context);
 assert.deepEqual(calls.sort(),['2','3']);
 assert.deepEqual(hints,[['3','NONE']]);
});
test('search source cannot identify a former session or a different search',()=>{
 const receipt={id:'12345678-1234-4234-8234-123456789012',query:'synthetic query',token:'synthetic A'};
 assert.equal(searchIdForSession(receipt,'synthetic query','synthetic A'),receipt.id);
 assert.equal(searchIdForSession(receipt,'synthetic query','synthetic B'),null);
 assert.equal(searchIdForSession(receipt,'new query','synthetic A'),null);
 assert.equal(searchIdForSession(receipt,'synthetic query',null),null);
});
