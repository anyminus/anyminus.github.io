import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
await mkdir('promo-live-proof',{recursive:true});
const browser=await chromium.launch();
try{
 for(const origin of ['https://anyminus.github.io/','https://anyminus.ru/']){
  // Cloudflare Pages and GitHub Pages publish independently. Check the exact
  // new asset marker before opening browser contexts; never accept old HTML.
  let current=false;
  for(let i=0;i<24;i++){
   try{const r=await fetch(origin,{cache:'no-store',signal:AbortSignal.timeout(8000)});current=r.ok&&(await r.text()).includes('/assets/stage.js?v=show8')}catch{}
   if(current)break;
   await new Promise(resolve=>setTimeout(resolve,5000));
  }
  assert.ok(current,'New homepage not published at '+origin);
  for(const viewport of [{width:1366,height:800},{width:390,height:844}]){
   const context=await browser.newContext({viewport});
   const p=await context.newPage();const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const response=await p.goto(origin,{waitUntil:'networkidle',timeout:45000});
   assert.equal(response.status(),200,origin+' HTTP '+response.status());
   assert.ok(await p.locator('script[src="/assets/stage.js?v=show8"]').count(),'waiting for hero sound removal');
   assert.equal(await p.locator('#ambience').count(),0);
   assert.equal(await p.locator('.hero .actions button').count(),0);
   assert.equal(await p.locator('.hero .actions a.primary').count(),1);
   assert.equal(await p.locator('#listen').count(),1);
   assert.ok(await p.locator('script[src="/assets/live.js?v=2"]').count(),'waiting for restored camera build');
   assert.equal(await p.locator('video[data-live="/assets/media/07.mp4?v=4"]').count(),2);
   assert.equal(await p.locator('video[data-live*="/live/ru/camera"]').count(),0);
   await p.locator('.chapters button').nth(1).click();
   await p.waitForFunction(()=>document.querySelector('.pin').dataset.step==='1');
   const clip=p.locator('.device video[data-live]').first();
   await p.waitForFunction(()=>{const v=document.querySelector('.device video[data-live]');return !v.paused&&v.currentTime>.1},{},{timeout:20000});
   const before=await clip.evaluate(v=>v.currentTime);
   await p.waitForTimeout(1000);
   const after=await clip.evaluate(v=>v.currentTime);assert.ok(after>before+.3,'video is frozen');
   assert.equal(await clip.evaluate(v=>v.muted),true);
   await p.screenshot({path:'promo-live-proof/'+new URL(origin).hostname+'-'+viewport.width+'.png'});
   await p.locator('.pin [data-live-sound]').click();
   assert.equal(await clip.evaluate(v=>v.muted),false);
   await p.locator('.pin [data-live-sound]').click();
   assert.equal(await clip.evaluate(v=>v.muted),true);
   await p.locator('.chapters button').nth(2).click();
   await p.waitForFunction(()=>document.querySelector('.pin').dataset.step==='2');
   await p.waitForFunction(()=>{const v=document.querySelectorAll('.device video[data-live]')[1];return !v.paused&&v.currentTime>.1},{},{timeout:20000});
   assert.equal(await clip.evaluate(v=>v.paused),true);
   const camera=p.locator('.device video[data-live]').nth(1);
   assert.ok((await camera.evaluate(v=>v.currentSrc)).endsWith('/assets/media/07.mp4?v=4'));
   await p.screenshot({path:'promo-live-proof/'+new URL(origin).hostname+'-'+viewport.width+'-camera.png'});
   const gallery=p.locator('.deck-item[aria-pressed=true] video');
   await gallery.scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>{const v=document.querySelector('.deck-item[aria-pressed=true] video');return v&&!v.paused&&v.currentTime>.1},{},{timeout:20000});
   assert.ok((await gallery.evaluate(v=>v.currentSrc)).endsWith('/assets/media/07.mp4?v=4'));
   await p.screenshot({path:'promo-live-proof/'+new URL(origin).hostname+'-'+viewport.width+'-gallery.png'});
   await p.locator('footer').scrollIntoViewIfNeeded();
   await p.waitForTimeout(800);assert.equal(await clip.evaluate(v=>v.paused),true);
   assert.ok(await p.locator('a[href="mailto:support@anyminus.ru"]').count());
   assert.deepEqual(errors,[]);
   console.log('LIVE PASS',origin,viewport.width,'moving video, audio toggle, offscreen pause, no JS errors');
   const enResponse=await p.goto(origin+'en/',{waitUntil:'networkidle',timeout:45000});
   assert.equal(enResponse.status(),200);
   assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),origin+'en/');
   assert.equal(await p.locator('html').getAttribute('lang'),'en');
   assert.equal(await p.locator('#ambience').count(),0);
   assert.equal(await p.locator('video[data-live*="/live/ru/"]').count(),0);
   assert.equal(await p.locator('video[data-live="/assets/media/live/en/camera.mp4?v=clean1"]').count(),2);
   await p.locator('.chapters button').nth(1).click();
   await p.waitForFunction(()=>{const v=document.querySelector('.device video[data-live]');return !v.paused&&v.currentTime>.1},{},{timeout:20000});
   await p.locator('.chapters button').nth(2).click();
   await p.waitForFunction(()=>{const v=document.querySelectorAll('.device video[data-live]')[1];return !v.paused&&v.currentTime>.1},{},{timeout:20000});
   await p.locator('.switcher button').nth(2).scrollIntoViewIfNeeded();
   await p.locator('.switcher button').nth(2).click();
   await p.waitForFunction(()=>{const v=document.querySelector('.deck-item[aria-pressed=true] video');return v&&!v.paused&&v.currentTime>.1},{},{timeout:20000});
   assert.ok((await p.locator('.deck-item[aria-pressed=true] video').evaluate(v=>v.currentSrc)).endsWith('/assets/media/live/en/share.mp4?v=clean1'));
   await p.locator('.studio .copy [data-lesson="10"]').click();
   await p.waitForFunction(()=>{const v=document.querySelector('dialog video');return v.currentSrc.endsWith('/assets/media/live/en/share.mp4?v=clean1')&&!v.paused&&v.currentTime>.1},{},{timeout:20000});
   await p.locator('#close').click();
   assert.deepEqual(errors,[]);
   // Verify the served audio repair bytes, not just DOM/version markers.
   for(const name of ['camera','share']){
     const expected=await readFile('assets/media/live/en/'+name+'.mp4');
     const r=await fetch(origin+'assets/media/live/en/'+name+'.mp4?v=clean1',{cache:'no-store',signal:AbortSignal.timeout(20000)});
     assert.ok(r.ok);
     assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),createHash('sha256').update(expected).digest('hex'));
   }
   console.log('LIVE PASS English clean audio hashes and chorus clips',origin,viewport.width);
   await context.close();
  }
  const p=await browser.newPage();
  assert.equal((await p.goto(origin+'sing/')).status(),404);
  for(const path of ['terms/','terms/en/']){
   assert.equal((await p.goto(origin+path)).status(),200);
   assert.ok(await p.locator('a[href^="mailto:support@anyminus.ru?subject="]').count());
  }
  await p.close();
 }
}finally{await browser.close()}
