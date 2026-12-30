import {test,expect} from '@playwright/test';
import {mockApi} from './fixture';
const languages=['ru','en','de','es','el','id','vi','th'].map(code=>({code}));
for(const {code} of languages)test('app routes '+code,async({page})=>{
 test.setTimeout(120000);
 await mockApi(page,'accepted');
 await page.addInitScript(lang=>{localStorage.setItem('anyminus:language',lang);sessionStorage.setItem('anyminus:playlist-mode','1')},code);
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 for(const route of ['home','search','favorites','history','profile','settings','karaoke-ready','karaoke-notifications','lyrics-notifications','artist/Test%20artist','live','track/101','prepare/101','player/101','playlists','playlist/11000000-0000-4000-8000-000000000001','lyrics-review','public-playlists-admin','collection/11000000-0000-4000-8000-000000000001','public-playlist/22000000-0000-4000-8000-000000000002','shared-playlist/22000000-0000-4000-8000-000000000002']){
  await page.goto('/#/'+route);
  await expect(page.locator('.app')).toHaveAttribute('lang',code);
  await expect(page.locator('body')).not.toHaveText('');
  await expect(page).toHaveURL(url=>url.hash==='#/'+route);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const info=await page.evaluate(()=>[location.hash,document.body.innerText.trim().slice(0,55),document.documentElement.scrollWidth-innerWidth]);
  expect.soft(info[0]).toBe('#/'+route);
  expect.soft(info[1]).toBeTruthy();
  expect.soft(info[2]).toBeLessThanOrEqual(1);
 }
 expect(errors).toEqual([]);
});
