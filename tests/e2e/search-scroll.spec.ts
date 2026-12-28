import {test,expect} from '@playwright/test';
import {mockApi,songs} from './fixture';

test('search reveals more songs on scroll and resets for a new query',async({page})=>{
 await mockApi(page);
 await page.route('**/demo/search?*',route=>{
  const q=new URL(route.request().url()).searchParams.get('q');
  const items=Array.from({length:25},(_,i)=>({...songs[0],providerTrackId:String(500+i),title:q+' song '+(i+1),durationMs:8000,pairOperationId:undefined}));
  return route.fulfill({json:{items,nextCursor:null}});
 });
 await page.goto('/#/search');
 const input=page.getByRole('textbox',{name:'Поиск песни'});
 await input.fill('Alpha');
 const results=page.locator('.search-track-list');
 await expect(results.getByText('Alpha song 20',{exact:true})).toBeAttached();
 await expect(results.getByText('Alpha song 21',{exact:true})).toHaveCount(0);
 await results.getByText('Alpha song 20',{exact:true}).scrollIntoViewIfNeeded();
 await expect(results.getByText('Alpha song 25',{exact:true})).toBeAttached();
 await input.fill('Beta');
 await expect(results.getByText('Beta song 20',{exact:true})).toBeAttached();
 await expect(results.getByText('Beta song 21',{exact:true})).toHaveCount(0);
});
