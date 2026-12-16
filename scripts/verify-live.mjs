import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('promo-live-proof',{recursive:true});
const browser=await chromium.launch();
try{
 for(const origin of ['https://anyminus.github.io/','https://anyminus.ru/']){
  for(const viewport of [{width:1366,height:800},{width:390,height:844}]){
   const context=await browser.newContext({viewport});
   const p=await context.newPage();const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const response=await p.goto(origin,{waitUntil:'networkidle',timeout:45000});
   assert.equal(response.status(),200,origin+' HTTP '+response.status());
   assert.ok(await p.locator('script[src*="live.js"]').count(),'waiting for new build');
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
   await p.locator('footer').scrollIntoViewIfNeeded();
   await p.waitForTimeout(800);assert.equal(await clip.evaluate(v=>v.paused),true);
   assert.ok(await p.locator('a[href="mailto:support@anyminus.ru"]').count());
   assert.deepEqual(errors,[]);
   console.log('LIVE PASS',origin,viewport.width,'moving video, audio toggle, offscreen pause, no JS errors');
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
