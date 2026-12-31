import {test,expect} from '@playwright/test';
import {mockApi} from './fixture';

for(const reducedMotion of ['no-preference','reduce'] as const)test('measured words follow paused seeks and respect '+reducedMotion,async({page})=>{
 await page.emulateMedia({reducedMotion});
 await mockApi(page,'guest',false,undefined,undefined,undefined,45);
 await page.route(/^https:\/\/[^/]+\/demo\/catalog\/media\/[^/]+\/lyrics(?:\?|$)/,route=>route.fulfill({json:{state:'available',format:'LRC',timing:'line',lines:[
  {text:'Fictional  words',startMs:0,endMs:27000,startOrigin:'source',words:[{text:'Fictional',startMs:2000,endMs:15000},{text:'words',startMs:15000,endMs:25000}]},
  {text:'Legacy line',startMs:30000,endMs:40000,startOrigin:'source'}
 ]},headers:{'Access-Control-Allow-Origin':route.request().headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Credentials':'true'}}));
 await page.goto('/#/track/101');
 const slider=page.getByRole('slider',{name:'Позиция песни'});
 await expect(slider).toBeEnabled({timeout:15000});
 const pause=page.getByRole('button',{name:'Пауза',exact:true});
 if(await pause.isVisible())await pause.click();
 async function seek(value:number){
  const max=Number(await slider.getAttribute('max')),box=await slider.boundingBox();
  if(!box||!Number.isFinite(max)||max<=0)throw Error('Timeline not ready');
  await slider.click({position:{x:8+(box.width-16)*value/max,y:box.height/2}});
  await expect.poll(async()=>Math.abs(Number(await slider.inputValue())-value)).toBeLessThan(.65);
 }
 const words=page.locator('.lyric.current [data-word-timing] > span');
 await seek(5);await expect(words).toHaveCount(2);
 const first=words.first(),second=words.last();
 const filled=reducedMotion==='reduce'?'filled':'filling';
 await expect(first).toHaveAttribute('data-word-state',filled);
 await expect(second).toHaveAttribute('data-word-state','pending');
 const mask=await first.evaluate(e=>({image:getComputedStyle(e).maskImage,position:getComputedStyle(e).maskPosition}));
 await seek(10);
 await expect(first).toHaveAttribute('data-word-state',filled);
 const later=await first.evaluate(e=>({image:getComputedStyle(e).maskImage,position:getComputedStyle(e).maskPosition}));
 if(reducedMotion==='reduce'){expect(mask.image).toBe('none');expect(later).toEqual(mask)}
 else{expect(mask.image).toContain('svg+xml');expect(later.position).not.toBe(mask.position)}
 await seek(20);await expect(second).toHaveAttribute('data-word-state',filled);
 await seek(1);await expect(first).toHaveAttribute('data-word-state','pending');
 await expect(second).toHaveAttribute('data-word-state','pending');
 await seek(35);await expect(page.locator('.lyric.current .lyric-text')).toHaveText('Legacy line');
 await expect(words).toHaveCount(0);
});

test('owner comparison uses one authenticated audio pair and never offers a decision',async({page})=>{
 const demo=await mockApi(page,'accepted',false,undefined,undefined,undefined,45);
 let writes=0;
 const line={text:'Fictional  words',startMs:0,words:[{text:'Fictional',startMs:1000,endMs:15000},{text:'words',startMs:15000,endMs:25000}]};
 const sample={kind:'full',ownerReviewRequired:true,trackId:'101',id:'22222222-2222-4222-8222-222222222222',pairId:'00000000-0000-4000-8000-000000000001',version:4,durationMs:45000,sourceSha:'b'.repeat(64),vocalsSha:'c'.repeat(64),resultSha:'a'.repeat(64),title:'Fixture comparison',artist:'Fixture',draft:[line],existing:[{text:line.text,startMs:0}],canPublish:false,canRework:false};
 await page.route('**/v1/lyrics-review/**',async route=>{
  const req=route.request(),headers={'access-control-allow-origin':req.headers().origin||'http://127.0.0.1:4173','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  expect(req.headers().authorization).toBe('Bearer test-telegram-only');
  if(req.method()!=='GET'){writes++;return route.fulfill({status:403,headers})}
  const endpoint=new URL(req.url()).pathname.split('/').pop();
  return route.fulfill({headers,json:endpoint==='access'?{owner:true}:endpoint==='pending'?{items:[],next:null,comparison:sample}:{items:[],next:null}});
 });
 await page.goto('/#/profile');await page.getByRole('button',{name:'Проверка караоке'}).click();
 const section=page.getByRole('region',{name:'Сравнение таймкодов'});await expect(section).toBeVisible();
 await section.getByRole('button',{name:'Fixture comparison',exact:true}).click();
 const player=page.getByRole('region',{name:'Плеер караоке'});await expect(player).toBeVisible();
 await expect.poll(()=>demo.media).toBe(2);
 const slider=player.getByRole('slider',{name:'Позиция песни'});await expect(slider).toBeEnabled();
 const box=await slider.boundingBox(),max=Number(await slider.getAttribute('max'));if(!box)throw Error('timeline missing');
 await slider.click({position:{x:8+(box.width-16)*5/max,y:box.height/2}});
 await expect(player.locator('.lyric.current [data-word-timing]')).toHaveCount(1);
 await player.getByRole('button',{name:'Как в приложении'}).click();
 await expect(player.locator('.lyric.current .lyric-text')).toHaveText('Fictional words');
 await expect(player.locator('[data-word-timing]')).toHaveCount(0);
 await player.getByRole('button',{name:'Новые таймкоды'}).click();
 await expect(player.locator('.lyric.current [data-word-timing]')).toHaveCount(1);
 await expect(player.getByText('Только сравнение · без публикации')).toBeVisible();
 for(const n of ['Опубликовать для всех','Оставить на доработку','Поделиться песней'])await expect(player.getByRole('button',{name:n,exact:true})).toHaveCount(0);
 expect(demo.media).toBe(2);expect(writes).toBe(0);
});
