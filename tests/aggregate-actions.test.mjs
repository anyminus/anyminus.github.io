import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {runInNewContext} from 'node:vm';
import {journeyRoute} from '../src/journeyRoute.mjs';

test('aggregate actions omit account and track, even before history consent',async()=>{
 const source=readFileSync(new URL('../src/analytics.ts',import.meta.url),'utf8');
 const js=stripTypeScriptTypes(source).replace(/^import .*$/gm,'').replace(/^export /gm,'');
 for(const hostname of ['anyminus.github.io','anyminus.pages.dev','go.anyminus.ru','app.anyminus.ru','localhost']){
  const sent=[];
  const ctx={window:{addEventListener(){}},location:{hostname},crypto,AbortSignal,journeyRoute,
   setTimeout(){return 1},clearTimeout(){},useRef:()=>({current:null}),useEffect:fn=>fn(),
   api:{auth:async()=>({accessToken:'guest'}),shortcutAnalytics:async(batch,token)=>{assert.equal(token,'guest');sent.push(...batch)}}};
  await runInNewContext(js+"\nsetAnalyticsTokenProvider(()=> 'account');useJourneyContext(null,{page:'track',id:'123'});enqueueJourney('mixer_open','123');flushShortcuts()",ctx);
  assert.deepEqual(sent.map(e=>e.kind),hostname==='localhost'?[]:['song_open','mixer_open']);
  for(const e of sent){assert.deepEqual(Object.keys(e).sort(),['eventId','kind','placement']);assert.equal(e.placement,'activity')}
 }
});
