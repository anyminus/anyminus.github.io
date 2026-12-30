import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {languages,t,detectLanguage} from '../src/i18n.mjs';
import {startupStatusCopy} from '../src/appStartup.mjs';
const catalog=readFileSync(new URL('../src/i18n.mjs',import.meta.url),'utf8');
const keys=catalog.split('\n').flatMap(line=>line.match(/^\s*("(?:[^"\\]|\\.)+")\s*:/)?.slice(1).map(JSON.parse)??[]);
const placeholders=s=>s.match(/\{\w+\}/g)?.sort()??[];
test('translation keys are unique',()=>{
 assert.ok(keys.length>1000);
 assert.equal(new Set(keys).size,keys.length);
});
for(const {code} of languages)test('localized messages '+code,()=>{
 assert.equal(detectLanguage([code+'-XX']),code);
 assert.equal(startupStatusCopy(code).length,3);
 for(const key of keys){
  const value=t(key,code);
  assert.ok(value.trim(),key);
  assert.deepEqual(placeholders(value),placeholders(key),key);
  if(code!=='ru')assert.doesNotMatch(value,/[а-яё]/iu,key);
 }
});
