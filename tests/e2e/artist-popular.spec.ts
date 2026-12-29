import {test,expect} from '@playwright/test';import {mockApi} from './fixture';
test('popular pages preserve provider order, deduplicate and retry without clearing',async({page})=>{
 await mockApi(page);let retries=0;
 const song=(id:string)=>({providerTrackId:id,title:'Popular '+id,artist:'Artist',durationMs:180000,coverUrl:null,providerLyricsFormat:'LRC'});
 await page.route(/^https:\/\/[^/]+\/demo\/artists\/popular(?:\?|$)/,async r=>{
  const q=new URL(r.request().url()).searchParams;
  if(q.has('cursor')){
   expect(q.get('artistId')).toBe('42');expect(q.get('cursor')).toBe('20');
   if(retries++===0)return r.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'}});
   return r.fulfill({json:{artistId:'42',name:'Artist',items:[song('2'),song('3')],nextCursor:null},headers:{'Access-Control-Allow-Origin':'*'}});
  }
  expect(q.get('name')).toBe('Artist');
  return r.fulfill({json:{artistId:'42',name:'Artist',items:[song('9'),song('2')],nextCursor:'20'},headers:{'Access-Control-Allow-Origin':'*'}});
 });
 await page.goto('/#/artist/Artist');await page.getByRole('button',{name:'Популярные песни'}).click();
 await expect(page.locator('.track-row .track-title')).toHaveText(['Popular 9','Popular 2']);await expect(page.locator('.track-row').getByText('Создать караоке',{exact:true})).toHaveCount(2);
 await expect.poll(()=>retries).toBe(1);await expect(page.getByRole('button',{name:'Повторить запрос'})).toBeVisible();
 await expect(page.locator('.track-row .track-title')).toHaveText(['Popular 9','Popular 2']);
 await page.getByRole('button',{name:'Повторить запрос'}).click();await expect(page.locator('.track-row .track-title')).toHaveText(['Popular 9','Popular 2','Popular 3']);
 await expect(page.getByRole('button',{name:'Загрузить ещё'})).toHaveCount(0);
});

test('ID-qualified artist route uses ID on initial API request',async({page})=>{await mockApi(page);await page.route(/^https:\/\/[^/]+\/demo\/artists\/popular(?:\?|$)/,async r=>{const q=new URL(r.request().url()).searchParams;expect(q.get('artistId')).toBe('42');expect(q.has('name')).toBe(false);return r.fulfill({json:{artistId:'42',name:'Artist',items:[{providerTrackId:'9',title:'Verified song',artist:'Artist',artistCredits:[{author_id:'42',name:'Artist'}],durationMs:180000}],nextCursor:null},headers:{'Access-Control-Allow-Origin':'*'}})});await page.goto('/#/artist/Artist?author_id=42');await page.getByRole('button',{name:'Популярные песни'}).click();await expect(page.getByRole('button',{name:'Verified song',exact:true})).toBeVisible()});

test('exact artist search puts one artist link above songs and navigates by verified ID',async({page})=>{
 await mockApi(page);
 const items=[{providerTrackId:'201',title:'First song',artist:'Soldatov, Guest',artistCredits:[{author_id:'42',name:'Soldatov'},{author_id:'43',name:'Guest'}],durationMs:8000},{providerTrackId:'202',title:'Second song',artist:'Soldatov',artistCredits:[{author_id:'42',name:'Soldatov'}],durationMs:8000},{providerTrackId:'203',title:'Soldatov',artist:'Different artist',durationMs:8000}];
 await page.route(/^https:\/\/[^/]+\/demo\/search\?/,r=>r.fulfill({json:{items,nextCursor:null},headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.goto('/#/search');const input=page.getByRole('textbox',{name:'Поиск песни'});await input.fill('sold');
 await expect(page.getByRole('button',{name:'First song',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Открыть артиста: Soldatov',exact:true})).toBeVisible();
 await input.fill('SOLDATOV');const artist=page.getByRole('button',{name:'Открыть артиста: Soldatov',exact:true});await expect(artist).toHaveCount(1);await expect(artist).toBeVisible();await expect(artist).toHaveClass(/ds-artist-card/);await expect(page.locator('.track-row')).toHaveCount(3);
 expect(await artist.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.track-row')!.getBoundingClientRect().top+1)).toBe(true);
 await artist.click();await expect(page).toHaveURL(/#\/artist\/Soldatov\?author_id=42$/);await expect(page.getByRole('heading',{name:'Soldatov',exact:true})).toBeVisible();await page.getByRole('button',{name:'Назад',exact:true}).click();await expect(input).toHaveValue('');await expect(page.locator('.track-row')).toHaveCount(0);
});

test('independent SDK artist suggestion shows portrait for surname and reordered diminutive with no matching songs',async({page})=>{
 await mockApi(page);const headers={'Access-Control-Allow-Origin':'*'};
 await page.route(/^https:\/\/[^/]+\/demo\/search\?/,r=>r.fulfill({json:{items:[],artists:[{author_id:'42',name:'Юлия Коган'}],nextCursor:null},headers}));
 await page.route(/^https:\/\/[^/]+\/demo\/artist-artwork\/42$/,r=>r.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGOcppHCgA0wYRUdtBIA54YBMulAnr4AAAAASUVORK5CYII=','base64'),contentType:'image/png'}));
 await page.goto('/#/search');const input=page.getByRole('textbox',{name:'Поиск песни'});const artist=page.getByRole('button',{name:'Открыть артиста: Юлия Коган',exact:true});
 await input.fill('Коган');await expect(artist).toBeVisible();await expect(artist.locator('.cover-slot')).toHaveAttribute('data-cover-state','loaded');
 await input.fill('Коган Юля');await expect(artist).toBeVisible();await artist.click();await expect(page).toHaveURL(/author_id=42$/);
});

test('search song rows are compact without clipping two artist lines or shrinking action targets',async({page})=>{
 await mockApi(page);await page.setViewportSize({width:390,height:844});
 const items=[{providerTrackId:'501',title:'Sleepless',artist:'Anathema',durationMs:251000,providerLyricsFormat:'NONE'},{providerTrackId:'502',title:'Sleepless',artist:'Relaxing With Sounds of Nature and Spa Music Natural White Noise Extended Artist Name',durationMs:251000,providerLyricsFormat:'NONE'}];
 await page.route(/^https:\/\/[^/]+\/demo\/search\?/,r=>r.fulfill({json:{items,nextCursor:null},headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.goto('/#/search');await page.getByRole('textbox',{name:'Поиск песни'}).fill('Sleepless');
 const rows=page.locator('.search-track-list .track-row');await expect(rows).toHaveCount(2);
 const sizes=await rows.evaluateAll(els=>els.map(el=>({height:el.getBoundingClientRect().height,top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,actionHeight:el.querySelector('.icon-button')!.getBoundingClientRect().height,artistHeight:el.querySelector('.track-artist-lines')!.getBoundingClientRect().height})));
 expect(sizes[0].height).toBeLessThanOrEqual(64);expect(sizes[1].height).toBeLessThanOrEqual(76);expect(sizes[1].artistHeight).toBeGreaterThan(15);expect(sizes[1].artistHeight).toBeLessThanOrEqual(30);expect(sizes[1].top-sizes[0].bottom).toBeLessThanOrEqual(1);expect(sizes.every(x=>x.actionHeight>=44)).toBe(true);
});

test('initial catalog skeleton is decorative and clears when songs arrive',async({page})=>{
 await mockApi(page);let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});
 await page.route(/^https:\/\/[^/]+\/demo\/search\?/,async r=>{await gate;await r.fulfill({json:{items:[{providerTrackId:'501',title:'Loaded song',artist:'Artist',durationMs:8000,providerLyricsFormat:'LRC'}],nextCursor:null},headers:{'Access-Control-Allow-Origin':'*'}})});
 try{await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/search');await page.getByRole('textbox',{name:'Поиск песни'}).fill('Loaded song');const skeleton=page.locator('.ds-track-skeleton');await expect(skeleton).toBeVisible();await expect(skeleton.locator('.ds-skeleton-art').first()).toHaveCSS('animation-name','none');await expect(skeleton.getByRole('button')).toHaveCount(0);await expect(page.locator('.track-row')).toHaveCount(0);}finally{release()}
 await expect(page.getByRole('button',{name:'Loaded song',exact:true})).toBeVisible();await expect(page.locator('.ds-track-skeleton')).toHaveCount(0);await expect(page.locator('.track-row.ds-track-row')).toHaveCount(1);
});

test('artist suggestions form one compact horizontally scrollable row above songs',async({page})=>{
 await mockApi(page);await page.setViewportSize({width:320,height:664});
 const artists=Array.from({length:8},(_,i)=>({author_id:String(710+i),name:'Artist '+i+' very long name'}));
 const items=[{providerTrackId:'501',title:'First search song',artist:'Other name',durationMs:8000,providerLyricsFormat:'LRC'}];
 await page.route(/^https:\/\/[^/]+\/demo\/search\?/,r=>r.fulfill({json:{items,artists,nextCursor:null},headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.goto('/#/search');const input=page.getByRole('textbox',{name:'Поиск песни'});await input.fill('Artist');
 const rail=page.getByRole('region',{name:'Артисты',exact:true}),scroller=rail.locator('.ds-artist-rail-scroll'),cards=rail.getByRole('button');
 await expect(cards).toHaveCount(8);await expect(input).toBeFocused();await expect(page.getByRole('button',{name:'First search song',exact:true})).toBeVisible();
 const geometry=await cards.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect(),p=el.querySelector('.search-artist-icon')!.getBoundingClientRect();return {y:r.y,height:r.height,width:r.width,portrait:p.width,portraitHeight:p.height}}));
 expect(geometry.every(x=>Math.abs(x.y-geometry[0].y)<1&&x.height>=44&&x.height<=96&&x.width>=44&&x.portrait===48&&x.portraitHeight===48)).toBe(true);
 expect(await scroller.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 const b=(await rail.boundingBox())!,song=(await page.locator('.search-track-list .track-row').first().boundingBox())!;expect(b.height).toBeLessThanOrEqual(124);expect(b.y+b.height).toBeLessThanOrEqual(song.y+1);
 await scroller.evaluate(el=>el.scrollLeft=el.scrollWidth);await expect(cards.last()).toBeInViewport();await cards.last().click();await expect(page).toHaveURL(/author_id=717$/);
});


test('ready artist tracks omit redundant database status and retain row actions',async({page})=>{
 await mockApi(page);
 await page.goto('/#/artist/Test%20artist');
 await page.getByRole('button',{name:'Готовые караоке',exact:true}).click();
 const rows=page.locator('.track-row');
 await expect(rows.getByRole('button',{name:'Test song one',exact:true})).toBeVisible();
 await expect(rows.getByRole('button',{name:'Test song two',exact:true})).toBeVisible();
 await expect(rows.locator('.track-database-status')).toHaveCount(0);
 await expect(rows.first().getByRole('button',{name:'В любимое',exact:true})).toBeVisible();
 await expect(rows.first().getByRole('button',{name:'Поделиться Test song one',exact:true})).toBeVisible();
});

test('artist rows show pending and review states without duplicate orders',async({page})=>{
 const app=await mockApi(page,'accepted');
 const pair='33000000-0000-4000-8000-000000000003';
 const song={providerTrackId:'801',title:'Pending lyrics song',artist:'Artist',durationMs:8000,providerLyricsFormat:'TEXT'};
 const pending={state:'ready',pairOperationId:pair,karaokeAvailable:false,karaokeUnavailableReason:'lyrics_generation_pending',lyricsFormat:'TEXT'};
 let statusReads=0;
 await page.route(/\/demo\/artists\/popular(?:\?|$)/,r=>r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{artistId:'42',name:'Artist',items:[
  {...song,karaokeStatus:pending},
  {...song,providerTrackId:'804',title:'New song'},
  {providerTrackId:'802',title:'Review song',artist:'Artist',durationMs:8000,providerLyricsFormat:'LRC',karaokeStatus:{...pending,karaokeUnavailableReason:'lyrics_quality_review'}},
  {providerTrackId:'803',title:'No lyrics song',artist:'Artist',durationMs:8000,providerLyricsFormat:'NONE'}
 ],nextCursor:null}}));
 await page.route(/\/demo\/karaoke\/status(?:\?|$)/,r=>{
  const headers={'Access-Control-Allow-Origin':r.request().headers().origin||'http://127.0.0.1:4173','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,OPTIONS'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  statusReads++;
  return r.fulfill({headers,json:pending});
 });
 await page.goto('/#/profile');await expect(page.getByText('Telegram · вход подтверждён',{exact:true})).toHaveClass('ds-visually-hidden');
 await page.evaluate(()=>{location.hash='#/artist/Artist?author_id=42'});
 const rows=page.locator('.track-row'),row=rows.filter({hasText:song.title});
 const review=rows.filter({hasText:'Review song'});
 await expect(row.getByText('Синхронизация текста',{exact:true})).toBeVisible();
 await expect(review.getByText('Ожидает проверки',{exact:true})).toBeVisible();
 for(const item of [row,review])await expect(item.getByRole('button',{name:'Создать караоке',exact:true})).toHaveCount(0);
 await expect(rows.filter({hasText:'No lyrics song'}).getByText('Уточняем статус текста…',{exact:true})).toBeVisible();
 await expect(rows.getByText('Подготавливаем текст песни',{exact:true})).toHaveCount(0);
 await expect(rows.getByText('Текст на проверке',{exact:true})).toHaveCount(0);
 const create=rows.filter({hasText:'New song'}).getByRole('button',{name:'Создать караоке',exact:true});
 await expect(create).toBeEnabled();
 const before=statusReads;
 await create.click();
 await expect.poll(()=>statusReads).toBeGreaterThan(before);
 await expect(rows.filter({hasText:'New song'}).getByText('Синхронизация текста',{exact:true})).toBeVisible();
 await expect(page).toHaveURL(/#\/artist\/Artist\?author_id=42$/);
 expect(app.enqueued).toBe(0);
});

test('artist streams unknown tracks while pagination fails',async({page})=>{
 await mockApi(page);
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
 const items=Array.from({length:20},(_,i)=>({providerTrackId:String(801+i),title:'Song '+i,artist:'Artist',durationMs:120000,...(i===0?{providerLyricsFormat:'NONE'}:{})}));
 await page.route(/\/demo\/artists\/popular(?:\?|$)/,r=>r.request().url().includes('cursor=')?
  r.fulfill({headers,status:503,json:{error:'artist_database_unavailable'}}):
  r.fulfill({headers,json:{artistId:'42',name:'Artist',items,nextCursor:'20'}}));
 await page.route(/\/demo\/notifications\/ticket\?scope=lyrics/,r=>r.fulfill({headers,json:{ticket:'test-ticket'}}));
 let send:((s:string)=>void)|undefined;
 await page.routeWebSocket(/\/demo\/notifications\/ws/,socket=>{send=s=>socket.send(s)});
 await page.goto('/#/artist/Artist');
 await page.getByRole('button',{name:'Популярные песни'}).click();
 const rows=page.locator('.track-row');
 await rows.last().scrollIntoViewIfNeeded();
 await expect(page.getByText(/HTTP 503.*DB/)).toBeInViewport();
 await page.evaluate(()=>window.scrollTo(0,0));
 await expect(page.getByRole('button',{name:'Повторить запрос'})).toBeInViewport();
 await expect.poll(()=>!!send).toBe(true);
 send!(JSON.stringify({type:'lyrics.status',state:'LRC',trackId:'802'}));
 await expect(rows.nth(1).getByText('Создать караоке')).toBeVisible();
 await expect(rows.first().getByText('Уточняем статус текста…')).toBeVisible();
});

test('Bi-2 publications update the open artist and survive stale list snapshots',async({page})=>{
 const app=await mockApi(page,'accepted');
 const subscriptions:string[][]=[];
 const songs=[['560468','Варвара'],['98098296','Мой рок-н-ролл']];
 const pair='33000000-0000-4000-8000-000000000003';
 const reads:string[]=[];
 const ready=new Set<string>();
 const headers={'Access-Control-Allow-Origin':'*'};
 const status=(id:string)=>({state:'ready',pairOperationId:pair,...(ready.has(id)?
  {karaokeAvailable:true,lyricsFormat:'LRC'}:
  {karaokeAvailable:false,karaokeUnavailableReason:'lyrics_generation_pending',lyricsFormat:'TEXT'})});
 await page.addInitScript(()=>{class MockSocket extends EventTarget{onopen:((e:Event)=>void)|null=null;onmessage:((e:MessageEvent)=>void)|null=null;onerror:((e:Event)=>void)|null=null;onclose:((e:Event)=>void)|null=null;constructor(_url:string,protocols:string[]){super();if(protocols?.[0]!=='anyminus.ready.v1')return;Reflect.set(window,'__readySocket',this);Reflect.set(window,'__readyProtocols',protocols);window.setTimeout(()=>{this.onopen?.(new Event('open'));this.onmessage?.(new MessageEvent('message',{data:JSON.stringify({type:'subscribed',v:1})}))},10)}send(message:string){if(message==='ping')this.onmessage?.(new MessageEvent('message',{data:'pong'}))}close(){}}Object.defineProperty(window,'WebSocket',{configurable:true,value:MockSocket});});
 await page.route(/^https:\/\/[^/]+\/demo\/notifications\/ticket$/,r=>{const req=r.request();if(req.method()==='OPTIONS')return r.fallback();const ids=req.postDataJSON().trackIds;subscriptions.push(ids);return r.fulfill({json:{ticket:ids.length?'track.signature':'public.signature',expiresIn:60},headers:{'Access-Control-Allow-Origin':'*'}})});
 await page.route(/\/demo\/artists\/popular(?:\?|$)/,r=>r.fulfill({headers,json:{
  artistId:'41114',name:'Би-2',items:songs.map(([providerTrackId,title])=>({
   providerTrackId,title,artist:'Би-2',artistCredits:[{name:'Би-2',author_id:'41114'}],durationMs:8000,providerLyricsFormat:'TEXT',karaokeStatus:status(providerTrackId)
  })),nextCursor:null}}));
 await page.route(/\/demo\/karaoke\/status(?:\?|$)/,r=>{
  const id=new URL(r.request().url()).searchParams.get('providerTrackId');
  if(r.request().method()==='OPTIONS'||!id||!songs.some(([key])=>key===id))return r.fallback();
  reads.push(id);return r.fulfill({headers,json:status(id)});
 });
 await page.goto('/#/profile');
 await expect(page.getByText('Telegram · вход подтверждён')).toHaveClass('ds-visually-hidden');
 await page.evaluate(()=>{location.hash='#/artist/Би-2?author_id=41114'});
 const rows=page.locator('.track-row');
 await expect(rows.getByText('Синхронизация текста',{exact:true})).toHaveCount(2);
 await expect.poll(()=>subscriptions.some(ids=>songs.every(([id])=>ids.includes(id)))).toBe(true);
 await page.waitForFunction(()=>Reflect.get(window,'__readyProtocols')?.[1]==='track.signature');
 const before=reads.length;
 await page.evaluate(()=>{for(const trackId of ['560468','98098296'])Reflect.get(window,'__readySocket').onmessage(new MessageEvent('message',{data:JSON.stringify({type:'karaoke.ready',v:1,trackId})}))});
 await expect.poll(()=>new Set(reads.slice(before)).size).toBe(2);
 await expect(rows.getByText('Синхронизация текста',{exact:true})).toHaveCount(2);
 for(const [id] of songs)ready.add(id);
 await page.evaluate(()=>{for(const trackId of ['560468','98098296'])Reflect.get(window,'__readySocket').onmessage(new MessageEvent('message',{data:JSON.stringify({type:'karaoke.ready',v:1,trackId})}))});
 for(const [,title] of songs){
  const row=rows.filter({hasText:title});
  await expect(row.getByRole('button',{name:'Открыть '+title,exact:true})).toBeVisible();
  await expect(row.getByText('Создать караоке')).toHaveCount(0);
 }
 await expect(rows.getByText('Синхронизация текста')).toHaveCount(0);
 await page.getByText('Готовые караоке',{exact:true}).click();
 for(const [,title] of songs)await expect(rows.getByRole('button',{name:title,exact:true})).toBeVisible();
 await page.getByText('Популярные песни',{exact:true}).click();
 for(const [,title] of songs)await expect(rows.getByRole('button',{name:'Открыть '+title,exact:true})).toBeVisible();
 expect(app.enqueued).toBe(0);
});
