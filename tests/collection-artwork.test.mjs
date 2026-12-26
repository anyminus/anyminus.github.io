import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionArtwork} from '../src/collectionArtwork.mjs';
test('semantic motifs combine ranking and theme without treating grammatical variants as generic hits',()=>{
 const winter=collectionArtwork('ym-7-8','Хиты Нового года');
 const rock=collectionArtwork('ym-9-10','Лучшие песни русского рока');
 assert.equal(winter.theme,'winter');assert.equal(winter.subtype,'hits');assert.ok(['tree','ornament','star'].includes(winter.hero));assert.equal(winter.motifs.length,3);
 assert.equal(rock.theme,'rock');assert.deepEqual(rock.motifs,['drums','lightning','vinyl']);
 assert.notEqual(winter.base,rock.base);
});
test('route aliases, normalization and repeat visits retain identical artwork; distinct IDs vary',()=>{
 const id='ym-7-8', title='Хиты Нового года';
 const spec=collectionArtwork(id,title);
 for(const prefix of ['external-','saved-external-'])assert.deepEqual(collectionArtwork(prefix+id,title),spec);
 assert.deepEqual(collectionArtwork(id,'  ХИТЫ   НОВОГО ГОДА  '),spec);
 assert.notEqual(collectionArtwork('ym-7-9',title).seed,spec.seed);
 const uuid='22000000-0000-4000-8000-000000000003';
 assert.deepEqual(collectionArtwork('public-'+uuid,title),collectionArtwork(uuid,title));
});

test('year and evergreen collections have distinct editorial heroes and palettes, never a generic trophy',()=>{
 const year=collectionArtwork('one','Лучшее за 2026'),evergreen=collectionArtwork('two','Вечные караоке-хиты');
 assert.equal(year.theme,'year');assert.equal(evergreen.theme,'timeless');
 assert.notEqual(year.base,evergreen.base);assert.notDeepEqual(year.motifs,evergreen.motifs);
 assert.equal(collectionArtwork('rap','Русский рэп: лучшее').theme,'rap');
});

test('winter dance and new-year hits are different art directions for every seed',()=>{
 for(let i=0;i<100;i++){
  const dance=collectionArtwork('dance-'+i,'Новогодний дэнс');
  const hits=collectionArtwork('hits-'+i,'Хиты Нового года');
  assert.equal(dance.subtype,'dance');assert.equal(hits.subtype,'hits');
  assert.notEqual(dance.hero,hits.hero);assert.notEqual(dance.layout,hits.layout);
  assert.notEqual(dance.base,hits.base);assert.equal(new Set([dance.hero,...dance.motifs]).size,4);
  assert.equal(new Set([hits.hero,...hits.motifs]).size,4);
 }
 const variants=Array.from({length:100},(_,i)=>collectionArtwork('winter-'+i,'Зимняя подборка'));
 assert.equal(new Set(variants.map(x=>x.hero)).size,4);
 assert.equal(new Set(variants.map(x=>x.layout)).size,4);
 assert.equal(new Set(variants.map(x=>x.pattern)).size,4);
 assert.ok(new Set(variants.map(x=>[x.hero,...x.motifs].join('|'))).size>15);
});

import {createDemoApi} from '../src/api.mjs';
for(const status of [403,502,503,504,415,429,200]){
 test('collection JPEG transport, initial status '+status,async()=>{
  const requests=[];
  const api=createDemoApi('https://api.example.org',async(url,init)=>{
   requests.push({url,init});
   return Response.json({ok:true},{status:requests.length===1?status:200});
  });
  const cover=new Blob(['jpeg'],{type:'image/jpeg'});
  const send=api.shareCollectionPrepare(cover,{requestId:'same',navigation:'am1_test',locale:'ru'},'test',new AbortController().signal);
  if(status===415||status===429)await assert.rejects(send,{status});
  else assert.deepEqual(await send,{ok:true});
  if([200,415,429].includes(status)){assert.equal(requests.length,1);return}
  assert.equal(requests.length,2);
  const [first,second]=requests;
  assert.equal(first.url,second.url);
  assert.deepEqual(second.init,{...first.init,body:await cover.arrayBuffer()});
  assert.equal(second.init.headers['Content-Type'],'image/jpeg');
  assert.equal(second.init.redirect,'error');
 });
}
test('persistent collection rejection stops after one retry',async()=>{
 let count=0;
 const api=createDemoApi('https://api.example.org',async()=>{count++;return Response.json({},{status:403})});
 await assert.rejects(api.shareCollectionPrepare(new Blob(['jpeg'],{type:'image/jpeg'}),{requestId:'same',navigation:'am1_test',locale:'ru'},'test',new AbortController().signal),{status:403});
 assert.equal(count,2);
});

import {collectionSharePhoto} from '../src/collectionSharePhoto.mjs';
test('share JPEG preserves provider slot and centered cover crop',()=>{
 const canvas={width:776,height:400},photo={naturalWidth:200,naturalHeight:200,style:{width:'72%'}};
 const crop=collectionSharePhoto(canvas,photo,false);
 assert.equal(crop.x+crop.width,776);
 assert.equal(crop.top+crop.h/2,200);
 assert.equal(crop.w,crop.h);
 assert.equal(crop.width,558.72);
 assert.equal(collectionSharePhoto(canvas,photo,true).x,0);
});
