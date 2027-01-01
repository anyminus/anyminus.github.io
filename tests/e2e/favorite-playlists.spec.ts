import {test,expect} from '@playwright/test';import {mockApi,createMockProfileState} from './fixture';test('save and reorder playlists independently from songs',async({page})=>{await mockApi(page);await page.addInitScript(()=>{if(!localStorage.getItem('anyminus:real-playlists'))localStorage.setItem('anyminus:real-playlists',JSON.stringify([{id:'p1',name:'First list',trackIds:['101']},{id:'p2',name:'Second list',trackIds:['102']}]))});await page.goto('/');await page.getByRole('button',{name:'Добавить плейлист в любимое: First list'}).click();await page.getByRole('button',{name:'Добавить плейлист в любимое: Second list'}).click();await page.getByRole('button',{name:'В любимое',exact:true}).first().click();await page.getByRole('navigation').getByRole('button',{name:'Любимое'}).click();await page.getByRole('button',{name:'Плейлисты · 2'}).click();await page.getByRole('button',{name:'Редактировать'}).click();await page.getByRole('button',{name:'Переместить Second list'}).focus();await page.keyboard.press('ArrowDown');await expect(page.locator('[data-sortable-id]').first()).toHaveAttribute('data-sortable-id','p1');await page.reload();await page.getByRole('button',{name:'Плейлисты · 2'}).click();await expect(page.locator('.playlist-open').first()).toContainText('First list');await page.getByRole('button',{name:'Убрать плейлист из любимого: First list'}).click();await expect(page.getByRole('button',{name:'Песни · 1'})).toBeVisible();await expect(page.getByRole('button',{name:'Плейлисты · 1'})).toBeVisible()});

test('cold favorite list resolves exact IDs without unrelated catalog scanning or exposed IDs',async({page})=>{
 await mockApi(page);
 await page.addInitScript(()=>{if(!localStorage.getItem('saved-test-seeded')){localStorage.setItem('saved-test-seeded','1');localStorage.setItem('anyminus:real-favorites',JSON.stringify(['101','102','103']));localStorage.removeItem('anyminus:real-track-cache')}});
 let scans=0;const exact:string[]=[];
 await page.route('**/demo/catalog?*',async route=>{
  const id=new URL(route.request().url()).searchParams.get('providerTrackId');if(id)exact.push(id);else scans++;
  await route.fallback();
 });
 await page.goto('/#/favorites');
 await expect(page.getByRole('button',{name:'Test song one',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Test song three',exact:true})).toBeVisible();
 await expect(page.getByText(/Открыть песню \d+/)).toHaveCount(0);
 expect(scans).toBe(0);expect([...new Set(exact)].sort()).toEqual(['101','102','103']);
 await page.reload();
 await expect(page.getByRole('button',{name:'Test song one',exact:true})).toBeVisible();
 expect(scans).toBe(0);
});
test('failed saved metadata keeps favorite and allows retry without an ID label',async({page})=>{
 await mockApi(page);
 await page.addInitScript(()=>{if(!localStorage.getItem('saved-error-seeded')){localStorage.setItem('saved-error-seeded','1');localStorage.setItem('anyminus:real-favorites',JSON.stringify(['99999']));localStorage.removeItem('anyminus:real-track-cache')}});
 let available=false;
 await page.route('**/demo/track-metadata/99999',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':req.headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET, OPTIONS'};
  if(req.method()==='OPTIONS'){await route.fulfill({status:204,headers});return}
  await route.fulfill({status:available?200:404,headers,json:available?{providerTrackId:'99999',title:'Recovered song',artist:'Recovered artist',durationMs:8000}:{}});
 });
 await page.goto('/#/favorites');
 await expect(page.getByText('Метаданные песни недоступны',{exact:true})).toBeVisible({timeout:20000});
 await expect(page.getByRole('button',{name:'Песни · 1'})).toBeVisible();
 await expect(page.getByText(/Открыть песню \d+/)).toHaveCount(0);
 available=true;
 await page.getByRole('button',{name:'Повторить',exact:true}).click();
 await expect(page.getByRole('button',{name:'Recovered song',exact:true})).toBeVisible({timeout:20000});
});


test('107 favorite display cards appear in order while exact metadata is still pending, without playback grants',async({page})=>{
 await mockApi(page);
 const ids=Array.from({length:107},(_,i)=>String(2000+i)).reverse();
 await page.addInitScript(ids=>{localStorage.setItem('anyminus:real-favorites',JSON.stringify(ids));localStorage.removeItem('anyminus:real-track-cache');localStorage.setItem('anyminus:favorite-cards:v2:guest',JSON.stringify(ids.map((id,i)=>({providerTrackId:id,title:`Cached fixture ${i}`,artist:'Fixture artist',coverUrl:null,pairOperationId:'not-a-grant'}))))},ids);
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});let inFlight=0,maximum=0,scans=0;
 await page.route('**/demo/catalog?*',async route=>{const id=new URL(route.request().url()).searchParams.get('providerTrackId');if(!id){scans++;await route.fallback();return;}if(route.request().method()==='OPTIONS'){await route.fallback();return;}inFlight++;maximum=Math.max(maximum,inFlight);try{await gate;await route.fallback()}finally{inFlight--}});
 try{
  await page.goto('/#/favorites');
  await expect(page.locator('.track-title')).toHaveCount(107);
  await expect(page.locator('.track-title').first()).toHaveText('Cached fixture 0');
  await expect(page.locator('.track-title').last()).toHaveText('Cached fixture 106');
  await expect(page.getByRole('button',{name:/Слушать оригинал/})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Создать караоке',exact:true})).toHaveCount(0);
  await expect.poll(()=>maximum).toBeGreaterThan(0);expect(maximum).toBeLessThanOrEqual(3);expect(scans).toBe(0);
 }finally{release();}
});


test('favorites restore the verified account cache rather than the guest cache on identity change',async({page})=>{
 const profile=createMockProfileState();profile.exists=true;profile.revision=1;profile.values={'anyminus:real-favorites':JSON.stringify(['555'])};
 await mockApi(page,'accepted',false,undefined,undefined,profile);
 await page.addInitScript(()=>{
  localStorage.setItem('anyminus:real-favorites',JSON.stringify(['555']));
  localStorage.setItem('anyminus:favorite-cards:v2:guest',JSON.stringify([{providerTrackId:'555',title:'Guest only',artist:'Fixture',coverUrl:null}]));
  localStorage.setItem('anyminus:favorite-cards:v2:00000000-0000-4000-8000-000000000099',JSON.stringify([{providerTrackId:'555',title:'Account only',artist:'Fixture',coverUrl:null}]));
 });
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});
 await page.route('**/demo/catalog?*',async route=>{if(new URL(route.request().url()).searchParams.get('providerTrackId')==='555'&&route.request().method()==='GET')await gate;await route.fallback()});
 try{
  await page.goto('/#/favorites');await expect(page.getByRole('button',{name:'Account only',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Guest only',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('anyminus:favorite-cards:v2:00000000-0000-4000-8000-000000000099')!)[0].title)).toBe('Account only');
 }finally{release();}
});

for(const persistent of [false,true])test(`favorites ${persistent?'resume from one list retry after a second 429':'continue after a bounded 429 cooldown'} without moving cards`,async({page})=>{
 await mockApi(page);
 const ids=Array.from({length:107},(_,i)=>String(3000+i));
 await page.addInitScript(ids=>{localStorage.setItem('anyminus:real-favorites',JSON.stringify(ids));localStorage.removeItem('anyminus:real-track-cache');localStorage.setItem('anyminus:favorite-cards:v2:guest',JSON.stringify(ids.map((id,i)=>({providerTrackId:id,title:`Rate fixture ${i}`,artist:'Fixture artist',coverUrl:null}))))},ids);
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});const batches:string[][]=[];
 await page.route('**/demo/catalog?*',async route=>{if(new URL(route.request().url()).searchParams.get('providerTrackId')&&route.request().method()==='GET')await gate;await route.fallback()});
 await page.route('**/demo/artists/popular/status?*',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':req.headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Expose-Headers':'Retry-After'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  batches.push((new URL(req.url()).searchParams.get('ids')||'').split(','));
  return (batches.length===2||persistent&&batches.length===3)?route.fulfill({status:429,headers:{...headers,'Retry-After':'1'},json:{}}):route.fulfill({status:200,headers,json:{items:[]}});
 });
 try{
  await page.goto('/#/favorites');const titles=page.locator('.track-title');
  await expect(titles).toHaveCount(107);await expect(titles.first()).toHaveText('Rate fixture 0');await expect(titles.last()).toHaveText('Rate fixture 106');
  if(persistent){
   const retry=page.getByRole('button',{name:'Повторить запрос',exact:true});
   await expect(retry).toBeVisible({timeout:10000});expect(batches.length).toBe(3);
   await expect(page.getByRole('status').filter({hasText:'Статус пока недоступен'})).toBeVisible();
   await expect(retry).toBeEnabled({timeout:10000});await retry.click();
   await expect.poll(()=>batches.length,{timeout:10000}).toBe(8);
   expect([batches[0],...batches.slice(3)].flat()).toEqual(ids);await expect(retry).toHaveCount(0);
  }else{
   await expect.poll(()=>batches.length,{timeout:10000}).toBe(7);
   expect(batches[1]).toEqual(batches[2]);expect([batches[0],...batches.slice(2)].flat()).toEqual(ids);
  }
  await expect(titles).toHaveCount(107);await expect(titles.first()).toHaveText('Rate fixture 0');await expect(titles.last()).toHaveText('Rate fixture 106');
  await expect(page.getByRole('button',{name:/Слушать оригинал/})).toHaveCount(0);
 }finally{release();}
});

test('leaving favorites during a rate-limit cooldown aborts the background status pass',async({page})=>{
 await mockApi(page);
 const ids=Array.from({length:45},(_,i)=>String(4000+i));
 await page.addInitScript(ids=>{localStorage.setItem('anyminus:real-favorites',JSON.stringify(ids));localStorage.setItem('anyminus:favorite-cards:v2:guest',JSON.stringify(ids.map((id,i)=>({providerTrackId:id,title:`Exit fixture ${i}`,artist:'Fixture',coverUrl:null}))))},ids);
 let calls=0;
 await page.route('**/demo/artists/popular/status?*',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':req.headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Expose-Headers':'Retry-After'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  calls++;return route.fulfill({status:429,headers:{...headers,'Retry-After':'2'},json:{}});
 });
 await page.goto('/#/favorites');await expect.poll(()=>calls).toBe(1);
 await page.getByRole('navigation').getByRole('button',{name:'Поиск',exact:true}).click();
 await expect(page).toHaveURL(/#\/search$/);await page.waitForTimeout(2300);expect(calls).toBe(1);
});
