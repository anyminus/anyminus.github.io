import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {appStartupScript,startupStatusCopy} from '../src/appStartup.mjs';

const data=new URLSearchParams({tgWebAppData:new URLSearchParams({user:JSON.stringify({language_code:'ru-RU'})}).toString()});
for(const [name,expected,opts] of [
 ['manual','es',{saved:'es',tg:'ru'}],
 ['Telegram SDK','ru',{tg:'ru_RU'}],
 ['before SDK','ru',{hash:'#'+data}],
 ['storage disabled','ru',{blocked:true,search:'?'+data}],
 ['Mini App retry','el',{mini:true}],
 ['ordinary browser ignores cached Telegram','de',{}],
 ['invalid data','de',{hash:'#tgWebAppData=user%3D%7B',saved:'constructor'}],
 ['unsupported Telegram','de',{tg:'fr'}],
 ['fallback','en',{device:'fr'}],
])test('startup locale: '+name,()=>{
 const panel={},listeners={},timers=[];
 const window={Telegram:{WebApp:{initDataUnsafe:{user:{language_code:opts.tg}}}},
  setTimeout:fn=>timers.push(fn),addEventListener:(key,fn)=>listeners[key]=fn};
 runInNewContext(appStartupScript(),{window,URLSearchParams,history:{state:{}},
  location:{hash:opts.hash||'',search:opts.search||''},navigator:{languages:[opts.device||'de-DE']},
  localStorage:{getItem(){if(opts.blocked)throw Error();return opts.saved}},
  sessionStorage:{getItem:key=>key.includes('context')?(opts.mini?'1':null):'el'},
  document:{getElementById:()=>panel,addEventListener(){}},clearTimeout(){}});
 timers[0]();
 assert.equal(panel.textContent,startupStatusCopy(expected)[0]);
 listeners['anyminus:startup-load-error']();
 assert.equal(panel.textContent,startupStatusCopy(expected)[1]);
});
