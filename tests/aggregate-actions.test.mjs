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
  const sent=[],listeners={};
  class Element{
   constructor(disabled){this.disabled=disabled}
   closest(){return this}
   matches(){return this.disabled}
  }
  const ctx={Element,document:{addEventListener:(key,fn)=>{listeners[key]=fn}},listeners,window:{addEventListener(){}},location:{hostname},crypto,AbortSignal,journeyRoute,
   setTimeout(){return 1},clearTimeout(){},useRef:()=>({current:null}),useEffect:fn=>fn(),
   api:{auth:async()=>({accessToken:'guest'}),shortcutAnalytics:async(batch,token)=>{assert.equal(token,'guest');sent.push(...batch)}}};
  await runInNewContext(js+"\nsetAnalyticsTokenProvider(()=> 'account');useJourneyContext(null,{page:'track',id:'123'});enqueueJourney('mixer_open','123');listeners.click?.({isTrusted:true,target:new Element(false)});listeners.click?.({isTrusted:false,target:new Element(false)});listeners.click?.({isTrusted:true,target:new Element(true)});listeners.click?.({isTrusted:true,target:null});flushShortcuts()",ctx);
  assert.deepEqual(sent.map(e=>e.kind),hostname==='localhost'?[]:['song_open','mixer_open','ui_click']);
  for(const e of sent){assert.deepEqual(Object.keys(e).sort(),['eventId','kind','placement']);assert.equal(e.placement,'activity')}
 }
});
