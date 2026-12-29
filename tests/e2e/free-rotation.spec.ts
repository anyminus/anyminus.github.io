import {test, expect} from '@playwright/test';

test('iPhone landscape launch and rotation keep the app visible', async ({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile'});
    if (screen.orientation) Object.defineProperty(screen.orientation,'lock',{value:async ()=>{
      document.documentElement.dataset.lockRequested='yes';
    }});
  });
  await page.setViewportSize({width:844,height:390});
  await page.route('**/v1/screen-rotation',route=>route.fulfill({json:{enabled:true},headers:{'access-control-allow-origin':'*'}}));
  await page.goto('/');
  for(const [width,height] of [[844,390],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    await expect(page.locator('[data-channel]').first()).toBeVisible({timeout:15000});
    await expect(page.locator('.portrait-notice')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-lock-requested','yes');
  }
});

test('returning to the app applies both changes without reloading',async({page})=>{
 let enabled=false;
 await page.addInitScript(()=>{
  Object.defineProperty(screen.orientation,'type',{configurable:true,get:()=>'landscape-primary'});
 });
 await page.route('**/v1/screen-rotation',route=>route.fulfill({json:{enabled},headers:{'access-control-allow-origin':'*'}}));
 await page.goto('/');
 const guard=page.locator('.portrait-notice');
 await expect(guard).toBeVisible();
 for(const value of [true,false]){
  enabled=value;
  await page.evaluate(()=>window.dispatchEvent(new Event('anyminus:telegram-resume')));
  await expect(guard).toHaveCount(value?0:1);
 }
});
