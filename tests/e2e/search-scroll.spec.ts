import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {mockApi,songs} from './fixture';

const cursor=(q:string,page:number)=>`sp1.${createHash('sha256').update(JSON.stringify([q,15])).digest('hex').slice(0,24)}.${page}.0.0`;
const tracks=(q:string,start:number,count=15)=>Array.from({length:count},(_,i)=>({...songs[0],providerTrackId:String(500+start+i),title:q+' song '+(start+i),durationMs:8000,pairOperationId:undefined}));
const searchUrl=(url:string)=>{const u=new URL(url);expect(u.searchParams.get('paging')).toBe('1');expect(u.searchParams.get('limit')).toBe('15');return {q:u.searchParams.get('q')!,next:u.searchParams.get('cursor')}};

test('search requests real pages on scroll, deduplicates, and keeps pages on Back',async({page})=>{
 await mockApi(page);
 const calls:Array<{q:string;next:string|null}>=[];
 await page.route('**/demo/search?*',async route=>{
  if(route.request().method()==='OPTIONS')return route.fallback();
  const req=searchUrl(route.request().url());calls.push(req);
  const {q,next}=req;
  if(next===null)return route.fulfill({json:{items:tracks(q,1),nextCursor:cursor(q,1)}});
  expect(next).toBe(cursor(q,1));
  return route.fulfill({json:{items:tracks(q,15),nextCursor:null}});
 });
 await page.goto('/#/search');
 const input=page.getByRole('textbox',{name:'Поиск песни'}),results=page.locator('.search-track-list');
 await input.fill('Alpha');
 await expect(input).toBeFocused();
 await input.press('Enter');
 await expect(input).not.toBeFocused();
 await expect(input).toHaveValue('Alpha');
 await expect(results.getByText('Alpha song 15',{exact:true})).toBeAttached();
 await expect(results.getByText('Alpha song 16',{exact:true})).toHaveCount(0);
 expect(calls).toEqual([{q:'Alpha',next:null}]);
 await results.getByText('Alpha song 15',{exact:true}).scrollIntoViewIfNeeded();
 await expect(results.getByText('Alpha song 29',{exact:true})).toBeAttached();
 await expect(results.getByText('Alpha song 15',{exact:true})).toHaveCount(1);
 expect(calls).toEqual([{q:'Alpha',next:null},{q:'Alpha',next:cursor('Alpha',1)}]);
 await results.getByRole('button',{name:'Alpha song 25',exact:true}).click();
 await expect(page).toHaveURL(/#\/track\//);
 await page.getByRole('button',{name:'Назад',exact:true}).click();
 await expect(input).toHaveValue('Alpha');await expect(results.getByText('Alpha song 29',{exact:true})).toBeAttached();
 expect(calls).toHaveLength(2);
 await input.click();
 await input.fill('Beta');
 await input.press('Enter');
 await expect(input).not.toBeFocused();
 await expect(input).toHaveValue('Beta');
 await expect(results.getByText('Beta song 15',{exact:true})).toBeAttached();
 await expect(results.getByText('Alpha song 29',{exact:true})).toHaveCount(0);
 await expect.poll(()=>calls.filter(x=>x.q==='Beta'&&x.next===null)).toHaveLength(1);
});

test('failed continuation keeps old songs and retries the same cursor',async({page})=>{
 await mockApi(page);let attempts=0;
 await page.route('**/demo/search?*',async route=>{
  if(route.request().method()==='OPTIONS')return route.fallback();
  const {q,next}=searchUrl(route.request().url());
  if(!next)return route.fulfill({json:{items:tracks(q,1),nextCursor:cursor(q,1)}});
  expect(next).toBe(cursor(q,1));
  if(++attempts===1)return route.fulfill({status:503,json:{error:'synthetic_unavailable'}});
  return route.fulfill({json:{items:tracks(q,16),nextCursor:null}});
 });
 await page.goto('/#/search');
 await page.getByRole('textbox',{name:'Поиск песни'}).fill('Retry');
 const list=page.locator('.search-track-list');
 await list.getByText('Retry song 15',{exact:true}).scrollIntoViewIfNeeded();
 const retry=list.getByRole('button',{name:'Повторить запрос',exact:true});
 await expect(retry).toBeVisible();await expect(list.getByText('Retry song 1',{exact:true})).toBeAttached();
 expect(attempts).toBe(1);
 await retry.click();await expect(list.getByText('Retry song 30',{exact:true})).toBeAttached();
 await expect(list.getByText('Retry song 1',{exact:true})).toBeAttached();expect(attempts).toBe(2);
});

test('a late continuation never appends to a different query',async({page})=>{
 await mockApi(page);
 let unblock=()=>{};const delayed=new Promise<void>(r=>{unblock=r});let started=false,finished=false;
 await page.route('**/demo/search?*',async route=>{
  if(route.request().method()==='OPTIONS')return route.fallback();
  const {q,next}=searchUrl(route.request().url());
  if(q==='Old'&&next){started=true;await delayed;await route.fulfill({json:{items:tracks(q,16),nextCursor:null}}).catch(()=>{});finished=true;return;}
  return route.fulfill({json:{items:tracks(q,1),nextCursor:q==='Old'?cursor(q,1):null}});
 });
 await page.goto('/#/search');
 const input=page.getByRole('textbox',{name:'Поиск песни'}),list=page.locator('.search-track-list');
 await input.fill('Old');await list.getByText('Old song 15',{exact:true}).scrollIntoViewIfNeeded();await expect.poll(()=>started).toBe(true);
 await input.fill('New');await expect(list.getByText('New song 15',{exact:true})).toBeAttached();unblock();
 await expect.poll(()=>finished).toBe(true);await expect(list.getByText('Old song 16',{exact:true})).toHaveCount(0);await expect(list.getByText('New song 1',{exact:true})).toBeAttached();
});

test('empty filtered window follows its continuation without showing not found',async({page})=>{
 await mockApi(page);let nextRequests=0;
 await page.route('**/demo/search?*',async route=>{
  if(route.request().method()==='OPTIONS')return route.fallback();
  const {q,next}=searchUrl(route.request().url());
  if(!next)return route.fulfill({json:{items:[],nextCursor:cursor(q,1)}});
  expect(next).toBe(cursor(q,1));nextRequests++;
  return route.fulfill({json:{items:tracks(q,1,1),nextCursor:null}});
 });
 await page.goto('/#/search');await page.getByRole('textbox',{name:'Поиск песни'}).fill('Filtered');
 const list=page.locator('.search-track-list');
 await expect(list.getByText('Filtered song 1',{exact:true})).toBeAttached();
 await expect(list.getByText('Песни не найдены',{exact:true})).toHaveCount(0);
 expect(nextRequests).toBe(1);
});
