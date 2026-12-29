import {test,expect} from '@playwright/test';
import {mockApi,pair} from './fixture';

const id='22222222-2222-4222-8222-222222222222';
const wave=()=>{const rate=24000,count=rate*8,buf=Buffer.alloc(44+count*2);
 buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);
 buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);
 buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);
 buf.write('data',36);buf.writeUInt32LE(count*2,40);
 for(let i=0;i<count;i++)buf.writeInt16LE(Math.round(4000*Math.sin(2*Math.PI*440*i/rate)),44+i*2);
 return buf;
};

test('a pending revision needs explicit private playback before publication',async({page})=>{
 const demo=await mockApi(page,'accepted');
 const media=wave(),uses:string[]=[],decisions:unknown[]=[];
 let published=false,publicPlayback=0;
 const cors=(origin:string)=>({'access-control-allow-origin':origin||'http://127.0.0.1:4173','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'});
 await page.route(/\/demo\/catalog\/playback(?:\?|$)/,route=>{publicPlayback++;return route.abort()});
 await page.route('**/v1/lyrics-review/**',async route=>{
  const req=route.request(),headers=cors(req.headers().origin);
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  expect(req.headers().authorization).toBe('Bearer test-telegram-only');
  const endpoint=new URL(req.url()).pathname.split('/').pop();
  const items=endpoint==='pending'&&!published?[{id,trackId:'101',title:'Закрытый черновик',artist:'Test artist'}]:[];
  return route.fulfill({json:endpoint==='access'?{owner:true}:{items,next:null},headers});
 });
 let failDownload=true;
 await page.route('**/demo/lyrics-quality/**',async route=>{
  const req=route.request(),url=new URL(req.url()),headers=cors(req.headers().origin);
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  expect(req.headers().authorization).toBe('Bearer test-telegram-only');
  if(url.pathname.endsWith('/publish-pending')){
   decisions.push(req.postDataJSON());published=true;return route.fulfill({json:{accepted:true},headers});
  }
  expect(url.searchParams.get('revision')).toBe(id);
  if(url.pathname.endsWith('/review'))return route.fulfill({headers,json:{
    revision:{id,trackId:'101',pairId:pair,durationMs:8000,version:published?5:4,active:true,state:published?'works':'unreviewed',parentRevision:null,sdkFormat:'NONE',resultSha:'a'.repeat(64),sourceSha:'b'.repeat(64),vocalsSha:'c'.repeat(64),publishedBefore:published},
    title:'Закрытый черновик',artist:'Test artist',canPublishPending:!published,
    lyrics:{format:'LRC',lines:[{text:'Новое начало',startMs:150},{text:'Новый конец',startMs:6800}]},lrc:'[00:00.15]Новое начало\n[00:06.80]Новый конец'
   }});
  // Production quality routes serve MPEG; Chromium decodes this synthetic PCM fixture by signature.
  if(url.pathname.endsWith('/media')&&failDownload)return route.fulfill({status:500,headers});
  if(url.pathname.endsWith('/media')){uses.push(url.searchParams.get('role')??'');return route.fulfill({body:media,contentType:'audio/mpeg',headers})}
  return route.fulfill({status:404,headers});
 });
 await page.goto('/#/profile');
 await page.getByRole('button',{name:'Проверка караоке'}).click();
 const queueRow=page.getByRole('button',{name:'Закрытый черновик',exact:true});
 const player=page.getByRole('region',{name:'Плеер караоке'});
 const play=player.getByRole('button',{name:'Воспроизвести',exact:true});
 const publish=player.getByRole('button',{name:'Опубликовать для всех',exact:true});
 for(let visit=0;visit<2;visit++){
  await expect(page.locator('.ds-track-row').filter({has:queueRow})).toBeVisible();
  await expect(page.getByRole('group',{name:'Фильтр песен'})).toHaveCount(0);
  await expect(page.getByText('Пока нет песен на проверку')).toHaveCount(0);
  if(visit===0)await queueRow.click();
  else await page.getByRole('button',{name:'Открыть Закрытый черновик',exact:true}).click();
  await expect(player.getByText('Новое начало',{exact:true})).toBeVisible();
  await expect(player.getByText('Новый конец',{exact:true})).toHaveCount(1);
  if(visit===0){
   const retry=player.getByRole('button',{name:'Повторить загрузку дорожек',exact:true});
   await expect(retry).toBeVisible();
   await expect(player.locator('.karaoke-dock-ready')).toBeVisible();
   await expect(publish).toBeDisabled();
   failDownload=false;
   await retry.click();
  }
  await expect(play).toBeEnabled();
  await expect(publish).toBeDisabled();
  expect(decisions).toEqual([]);
  await play.click();
  await expect(publish).toBeEnabled();
  if(visit===0)await player.getByRole('button',{name:'Назад',exact:true}).click();
 }
 expect(uses.sort()).toEqual(['instrumental','vocals']);
 expect(publicPlayback).toBe(0);
 expect(demo.media).toBe(0);
 await expect(player.getByRole('button',{name:'Поделиться песней'})).toHaveCount(0);
 await publish.click();
 const confirm=player.getByRole('button',{name:'Подтвердить',exact:true});
 await expect(confirm).toBeDisabled();
 await player.getByRole('checkbox',{name:'Я проверил полный черновик'}).check();
 await confirm.click();
 await expect(page.getByText('Караоке опубликовано.',{exact:true})).toBeVisible();
 expect(decisions).toEqual([{generatedResultId:id,reviewVersion:4}]);
});
