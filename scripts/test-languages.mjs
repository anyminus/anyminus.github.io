import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const js=await readFile(new URL('../dist/assets/languages.js',import.meta.url),'utf8');
for(const [languages,path,stored,expected] of [
 [['th-TH'],'/',null,'th'],[['vi-VN'],'/',null,'vi'],[['in-ID'],'/',null,'id'],[['tl-PH'],'/',null,'fil'],
 [['de','ms-MY'],'/',null,'ms'],[['de'],'/',null,'en'],[['ru-RU'],'/en/','ru','en'],
 [['en'],'/th/',null,'th'],[['en-US'],'/','ru','ru'],[['en-US'],'/',null,'en'],[['ru'],'/',null,'ru']
]){
 const root={lang:path.split('/')[1]||'ru'},location={pathname:path,search:'?utm_source=test',hash:'#mix'};
 const item={querySelector:()=>({}),setAttribute(){},removeAttribute(){},dataset:{}};
 const document={documentElement:root,createTreeWalker:()=>({nextNode:()=>false}),getElementById:()=>item,
 querySelector:()=>item,querySelectorAll:()=>[],dispatchEvent(){}};
 let saved=stored;
 const context={window:{},document,navigator:{languages},location,Event:class{},NodeFilter:{},
  history:{replaceState(a,b,url){assert.ok(url.endsWith('?utm_source=test#mix'));location.pathname=url.split('?')[0]}},
  localStorage:{getItem:()=>saved,setItem:(key,val)=>saved=val,removeItem:()=>saved=null}};
 runInNewContext(js,context);
 assert.equal(root.lang,expected);
 item.value='vi';item.onchange();assert.equal(saved,'vi');assert.equal(root.lang,'vi');
 item.value='auto';item.onchange();assert.equal(saved,null);
}
