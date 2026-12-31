import {test,expect} from '@playwright/test';
import {mockApi} from './fixture';

test('home app share uses the server-issued Telegram link and exposes the attribution notice',async({page})=>{
 await mockApi(page,'accepted');
 const code='0123456789abcdef0123456789abcdef';
 const url='https://t.me/anyminusbot?startapp=sh1_'+code;
 const requests:unknown[]=[];
 await page.route(/^https:\/\/[^/]+\/v1\/share\/prepare$/,async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':req.headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Headers':'content-type, authorization','Access-Control-Allow-Methods':'POST, OPTIONS'};
  if(req.method()==='OPTIONS'){await route.fulfill({status:204,headers});return}
  requests.push(req.postDataJSON());
  await route.fulfill({status:200,json:{code,url,messageId:null,expiresAt:null},headers});
 });
 await page.goto('/#/profile');
 await expect(page.getByText('Telegram · вход подтверждён')).toHaveClass('ds-visually-hidden');
 await page.getByRole('button',{name:'Главная',exact:true}).click();
 await page.getByRole('button',{name:'Поделиться приложением',exact:true}).click();
 const sheet=page.getByRole('dialog',{name:'Поделиться приложением'});
 await expect(sheet.getByRole('textbox',{name:'Ссылка для отправки'})).toHaveValue(url);
 await expect(sheet.getByText('Код приглашения в ссылке позволяет учесть, кто пригласил пользователя.')).toBeVisible();
 expect(requests).toHaveLength(1);
 expect(requests[0]).toMatchObject({placement:'home',locale:'ru',trackId:null});
 await sheet.getByRole('button',{name:'Закрыть',exact:true}).click();
 await expect(sheet).toHaveCount(0);
});

test('guest share exposes an ordinary link without inventing an attributed invitation',async({page})=>{
 await mockApi(page,'guest');
 await page.goto('/#/home');
 await page.getByRole('button',{name:'Поделиться приложением',exact:true}).click();
 const sheet=page.getByRole('dialog',{name:'Поделиться приложением'});
 await expect(sheet.getByRole('textbox',{name:'Ссылка для отправки'})).toHaveValue(new URL('/#/home',page.url()).href);
 await expect(sheet.getByText('Обычная ссылка без статистики приглашений.')).toBeVisible();
});

test('guest shares a public playlist snapshot without exposing private collection identity',async({page})=>{
 await mockApi(page,'guest');
 await page.addInitScript(()=>{localStorage.setItem('anyminus:real-playlists',JSON.stringify([{id:'private-list-identity',name:'Private name',trackIds:['101','102']}]))});
 await page.goto('/#/collection/private-list-identity');
 await page.getByRole('button',{name:'Поделиться подборкой'}).click();
 const sheet=page.getByRole('dialog',{name:'Поделиться подборкой'});
 const field=sheet.getByRole('textbox',{name:'Ссылка для отправки'});
 await expect(field).toHaveValue(/#\/shared-playlist\/am1_/);
 const url=new URL(await field.inputValue()),payload=url.hash.split('/').at(-1)!;
 expect(JSON.parse(Buffer.from(payload.slice(4),'base64url').toString('utf8'))).toEqual(['p',['101','102']]);
 await sheet.getByRole('button',{name:'Закрыть',exact:true}).click();
 await page.goto('/#/shared-playlist/'+payload);
 await expect(page.locator('.screen-header .recording-star-actions').getByRole('button',{name:'Поделиться подборкой'})).toBeVisible();
 await expect(page.getByText('Общая подборка',{exact:true})).toBeVisible();
 await expect(page.getByText('Private name',{exact:true})).toHaveCount(0);
});

test('artist share prepares a native attributed card for the exact artist and shows the portrait',async({page})=>{
 await mockApi(page,'accepted');
 const artist='Дельфин',authorId='42',code='0123456789abcdef0123456789abcdef';
 const navigation='am1_'+Buffer.from(JSON.stringify(['a',artist,authorId]),'utf8').toString('base64url');
 const url='https://t.me/anyminusbot?startapp=sh2_'+code+'_'+navigation;
 const requests:unknown[]=[];
 await page.route(/^https:\/\/[^/]+\/demo\/artist-artwork\/42$/,r=>r.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGOcppHCgA0wYRUdtBIA54YBMulAnr4AAAAASUVORK5CYII=','base64'),contentType:'image/png'}));
 await page.route(/^https:\/\/[^/]+\/v1\/share\/(prepare|result)$/,async r=>{
  const req=r.request(),headers={'Access-Control-Allow-Origin':req.headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Headers':'content-type, authorization','Access-Control-Allow-Methods':'POST, OPTIONS'};
  if(req.method()==='OPTIONS'){await r.fulfill({status:204,headers});return}
  if(req.url().endsWith('/result')){await r.fulfill({status:200,json:{ok:true},headers});return}
  requests.push(req.postDataJSON());
  await r.fulfill({status:200,json:{code,url,messageId:'synthetic-artist-card',expiresAt:Math.floor(Date.now()/1000)+3600},headers});
 });
 await page.goto('/#/artist/'+encodeURIComponent(artist)+'?author_id='+authorId);
 await page.evaluate(()=>{const app=Reflect.get(window,'Telegram').WebApp;app.isVersionAtLeast=()=>true;app.shareMessage=(id:string,done:(sent:boolean)=>void)=>{Reflect.set(window,'__testArtistPreparedMessage',id);done(true)}});
 await page.getByRole('button',{name:'Поделиться артистом',exact:true}).click();
 const sheet=page.getByRole('dialog',{name:'Поделиться артистом'});
 await expect(sheet.locator('.share-preview img')).toHaveAttribute('src',/\/demo\/artist-artwork\/42$/);
 await expect(sheet.getByRole('textbox',{name:'Ссылка для отправки'})).toHaveValue(url);
 await sheet.getByRole('button',{name:'Отправить в Telegram',exact:true}).click();
 await expect(sheet).toHaveCount(0);
 expect(await page.evaluate(()=>Reflect.get(window,'__testArtistPreparedMessage'))).toBe('synthetic-artist-card');
 expect(requests).toEqual([expect.objectContaining({placement:'artist',trackId:null,navigation,surface:'mini'})]);
});
