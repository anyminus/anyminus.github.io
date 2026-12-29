import {test,expect} from '@playwright/test';
import {mockApi} from './fixture';
test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']},permissions:['camera','microphone']});
test('Stars in player and result',async({page})=>{
 test.setTimeout(75000);
 await page.setViewportSize({width:390,height:844});
 await mockApi(page,'accepted',false,'supported');
 await page.route('**/v1/profile/stars',r=>r.fulfill({json:{total:0,id:'test'},headers:{'Access-Control-Allow-Origin':r.request().headers().origin||'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'}}));
 await page.goto(process.env.SITE!);
 console.log('SITE',page.url());
 await expect(page.locator('script[src*="index-DAmMBaM-"],script[src*="main-Drd4T0-v"]').first()).toBeAttached();
 await page.evaluate(()=>Object.assign((window as any).Telegram.WebApp,{openInvoice:()=>{throw Error('unexpected payment')}}));
 async function check(root:string){
 const star=page.locator(root).getByRole('button',{name:'Поддержать AnyMinus'});
 await expect(star.locator('.am-gold')).toBeVisible();
 await star.click();
 const sheet=page.getByRole('dialog',{name:'Поддержать AnyMinus'});
 await expect(sheet).toBeVisible();
 await sheet.getByRole('button',{name:'25',exact:true}).click();
 await expect(sheet.locator('.am-pay')).toContainText('25');
 await sheet.getByRole('button',{name:'Закрыть',exact:true}).click();
 await expect(sheet).toHaveCount(0);
 console.log('PASS STARS',root);
 }
  await page.getByRole('button',{name:'Test song one',exact:true}).click();
 await expect(page.getByRole('button',{name:'Пауза',exact:true})).toBeVisible();
 await check('.transport-left');
  await page.getByRole('button',{name:/Записать видео/}).click();await page.getByRole('dialog',{name:'Вы в наушниках?'}).getByRole('button',{name:'Нет',exact:true}).click();
 await page.getByRole('button',{name:'Начать запись',exact:true}).click();
  await expect(page.getByRole('timer').filter({hasText:/^REC \d+:\d{2}$/})).toBeVisible({timeout:20000});
 await expect(page.getByRole('slider',{name:'Позиция песни'})).toBeEnabled();
 await page.waitForTimeout(1300);
  await page.getByRole('button',{name:'Остановить',exact:true}).click();
 await check('.recording-result-heading');
});