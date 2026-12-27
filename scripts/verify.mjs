import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir,stat} from 'node:fs/promises';
import sharp from 'sharp';
import {getPromoOrigin,githubPromoOrigin} from './promo-origin.mjs';
const origin=getPromoOrigin();
const cloudflareOrigin='https://anyminus.ru/';
assert.equal(getPromoOrigin('github-pages'),githubPromoOrigin);
assert.equal(getPromoOrigin('cloudflare-pages'),cloudflareOrigin);
for(const bad of ['', '__proto__', 'https://other.invalid/', 'CLOUDFLARE-PAGES'])assert.throws(()=>getPromoOrigin(bad),/ANYMINUS_PROMO_TARGET/);
const dir=new URL('../dist/',import.meta.url);
assert.deepEqual(await readdir(new URL('room/',dir)),['index.html']);
const roomPage=await readFile(new URL('room/index.html',dir),'utf8');
assert.ok(roomPage.includes("getContext('webgl2'"));
assert.ok(roomPage.includes('new T.WebGLRenderer'));
assert.ok(!roomPage.includes('data:audio/'));
assert.deepEqual(await readFile(new URL('LICENSE.txt',dir)),await readFile(new URL('../LICENSE.txt',import.meta.url)));
const expected=['sandbox','room','.nojekyll','LICENSE.txt','banner-v1.jpg','brand.svg','index.html','assets','terms','404.html','social-preview-v2.jpg','story-v1.jpg','en'];
function verifyLaunchLinks(html,count){
 const links=Array.from(html.matchAll(/href="(https:\/\/t\.me\/anyminusbot[^"]*)"/g),m=>m[1]);
 assert.deepEqual(links.filter(url=>url!=='https://t.me/anyminusbot?start=support'),
   Array(count).fill('https://t.me/anyminusbot?startapp=website'));
}
const html=await readFile(new URL('index.html',dir),'utf8');
verifyLaunchLinks(html,6);
assert.equal((html.match(/class="am-copy"/g)||[]).length,6);
assert.equal((html.match(/class="am-frame"/g)||[]).length,6);
assert.ok(html.includes('href="https://t.me/anyminusbot?start=support"'));
assert.ok(!html.includes('promo.js') && !html.includes('autoplay'));
for(const match of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)){
 const url=new URL(match[1],origin);
 assert.equal(url.origin,new URL(origin).origin);
 assert.ok((await stat(new URL(url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':''),dir))).size>0,match[1]);
}
assert.ok(!html.includes('/sing/'));
for(const locale of ['','en/']){
 const legal=await readFile(new URL('terms/'+locale+'index.html',dir),'utf8');
 assert.ok(legal.includes('mailto:support@anyminus.ru?subject=') && !legal.includes('{{') && !legal.includes('<script'));
 for(const id of ['terms','rights','licensing','privacy','cookies','consent'])assert.ok(legal.includes('id="'+id+'"'));
}
const english=await readFile(new URL('en/index.html',dir),'utf8');
verifyLaunchLinks(english,6);
for(const code of ['id','ms','th','fil','vi']){
 expected.push(code);
 const page=await readFile(new URL(code+'/index.html',dir),'utf8');
 verifyLaunchLinks(page,6);
 assert.equal((page.match(/class="am-copy"/g)||[]).length,6);
 assert.ok(page.includes('<html lang="'+code+'">')&&page.includes('rel="canonical" href="'+origin+code+'/"'));
 assert.ok(!page.includes('{{')&&!page.includes('/live/ru/'));
 assert.deepEqual(page.match(/data-live="[^"]+"/g),english.match(/data-live="[^"]+"/g));
 assert.equal(page.includes('/assets/metrika.js?v=115422549'),origin===cloudflareOrigin);
}
assert.equal((english.match(/class="am-copy"/g)||[]).length,6);
for (const [page, locale] of [[html, ''], [english, 'en/']]) {
 const legal = await readFile(new URL('terms/'+locale+'index.html',dir),'utf8');
 for (const id of ['rights','licensing']) {
  assert.ok(page.includes('href="/terms/'+locale+'#'+id+'"'));
  const section = legal.split('<section id="'+id+'">')[1].split('</section>')[0];
  assert.ok(section.includes('mailto:support@anyminus.ru?subject='));
  assert.ok(section.includes('href="#'+(id==='rights'?'licensing':'rights')+'"'));
 }
}
for(const page of [html,english]){assert.ok(page.includes('id="landingAnalyticsConsent" type="checkbox"')&&page.includes('/assets/landing-analytics.js?v=1'));assert.ok(!/id="landingAnalyticsConsent"[^>]*checked/.test(page));}
const telemetry=await readFile(new URL('assets/landing-analytics.js',dir),'utf8');
assert.ok(telemetry.includes("if(!control.checked)return")&&telemetry.includes("credentials:'omit'")&&telemetry.includes("JSON.stringify({kind})")&&telemetry.includes("https://anyminus.ru"));
assert.ok(english.includes('<html lang="en">')&&english.includes('rel="canonical" href="'+origin+'en/"')&&english.includes('href="/" lang="ru"')&&html.includes('href="/en/" lang="en"'));
assert.ok(!english.includes('id="ambience"')&&!english.includes('/media/live/ru/')&&!english.includes('Матушка'));
assert.ok(english.includes('data-live="/assets/media/live/en/share.mp4?v=clean1"'));
const enAssets=new URL('assets/media/live/en/',dir);
const enReceipt=JSON.parse(await readFile(new URL('receipt.json',enAssets),'utf8'));
assert.ok(enReceipt.lang==='en'&&/^\d+$/.test(enReceipt.track)&&/^Jingle Bells? Rock — Bobby Helms$/i.test(enReceipt.title));
assert.ok(Number.isFinite(enReceipt.chorusStartSeconds)&&Math.abs(enReceipt.cameraStartSeconds-enReceipt.chorusStartSeconds)<5);
assert.equal(enReceipt.cameraSource,'previously_approved_photorealistic_demo_crop');
assert.equal(enReceipt.shareAudioSource,'actual_local_recording_file');
assert.equal(enReceipt.microphoneSource,'silent_pcm_wav');
for(const name of ['player','camera','share']){
 const b=await readFile(new URL(name+'.mp4',enAssets));
 assert.equal(b.toString('ascii',4,8),'ftyp');
 assert.equal(createHash('sha256').update(b).digest('hex'),enReceipt.hashes[name]);
}
for(const name of ['player','camera','share','track','effects']){
 const m=await sharp(await readFile(new URL(name+'.jpg',enAssets))).metadata();
 assert.equal(m.format,'jpeg');assert.equal(m.width,390);assert.equal(m.height,844);
}
const qa=JSON.parse(await readFile(new URL('../lessons/quality.json',import.meta.url),'utf8'));
{
 const assets=new URL('assets/',dir);
 const page=html;
 const stage=await readFile(new URL('stage.js',assets),'utf8');
 assert.ok(!page.includes('id="ambience"') && !stage.includes('#ambience'));
 assert.ok(page.includes('id="listen"') && stage.includes("$('#listen').onclick=toggleSound") && page.includes('data-live-sound'));
 assert.ok(page.includes('controls playsinline') && stage.includes("film.src='/assets/media/'") && page.includes('/assets/media/07-poster.jpg?v=4') && stage.includes('getByteFrequencyData'));
 assert.ok(!page.includes('autoplay') && !stage.includes('getUserMedia'));
 assert.ok(stage.includes('AudioContext') && stage.includes('prefers-reduced-motion'));
 for(const link of page.matchAll(/href="#([^"]+)"/g))assert.ok(page.includes('id="'+link[1]+'"'));
 const live=await readFile(new URL('live.js',assets),'utf8');
 assert.ok(live.includes('IntersectionObserver') && live.includes('visibilitychange'));
 assert.equal((page.match(/data-live="\/assets\/media\/07\.mp4\?v=4"/g)||[]).length,2);
 assert.equal((page.match(/poster="\/assets\/media\/07-poster\.jpg\?v=4"/g)||[]).length,2);
 assert.ok(!page.includes('/assets/media/live/ru/camera.'));
 assert.deepEqual(await readFile(new URL('media/07-poster.jpg',assets)),await readFile(new URL('../lessons/posters/07.jpg',import.meta.url)));
 for(const name of ['player']){
  const file=await readFile(new URL('media/live/ru/'+name+'.mp4',assets));
  assert.equal(file.toString('ascii',4,8),'ftyp');assert.ok(file.length>10000);
 }
 const demos=[...new Set(Array.from(page.matchAll(/data-lesson="([0-9]+)"/g),m=>m[1]))].sort();
 assert.deepEqual(demos,['01','03','07','10']);
 for(const id of demos){
   const file=await readFile(new URL('media/'+id+'.mp4',assets));
   assert.equal(createHash('sha256').update(file).digest('hex'),qa.find(x=>x.id===id).sha256);
   if(origin===githubPromoOrigin)assert.deepEqual(file,await readFile(new URL('lessons/media/'+id+'.mp4',dir)));
 }
 assert.deepEqual(await readFile(new URL('media/brand.svg',assets)),await readFile(new URL('brand.svg',dir)));
 for(const file of ['cover','friends','camera','effects','player','share','track']){
   const image=await sharp(await readFile(new URL('media/'+file+'.jpg',assets))).metadata();
   assert.ok(image.width>=400 && image.height>=700 && image.format==='jpeg',file);
 }
 for(const file of ['style.css','legal.css','media/ink.ttf','media/Caveat-OFL.txt','media/Inter-LICENSE.txt','media/inter.woff2'])assert.ok((await stat(new URL(file,assets))).size>1000);
}
{
 expected.push('lessons');
 const path=new URL('lessons/',dir), text=await readFile(new URL('index.html',path),'utf8');
 assert.equal((text.match(/data-id="[0-9]{2}"/g)||[]).length,12);
 assert.ok(text.includes('id="lesson-video"')&&text.includes('playsinline preload="metadata"')&&!/\bautoplay(?:\s|=|>)/.test(text));
 assert.ok(text.includes('id="catalog-tools"')&&text.includes('id="find"')&&text.includes('<dialog')&&text.includes('data-edition="3"')&&text.includes('data-media-edition="4"')&&text.includes('id="start"')&&text.includes(origin+'lessons/') && text.includes(origin+'social-preview-v2.jpg'));
 assert.ok(text.includes('data-palette="anyminus"')&&text.includes('lessons.css?v=5'));
 const palette=await readFile(new URL('lessons.css',path),'utf8');
 for(const token of ['#FFB34D','#FF467D','#E92BE7','#8837F8','#251078','#090710','#101019'])assert.ok(palette.includes(token),token);
 assert.ok(!palette.includes('#ddfa7b'));
 verifyLaunchLinks(text,1);
 assert.equal(qa.length,12);
 for(let i=1;i<=12;i++){
  const id=String(i).padStart(2,'0'), mp4=await readFile(new URL('media/'+id+'.mp4',path)), jpg=await readFile(new URL('posters/'+id+'.jpg',path));
  const version=['07','08','09','10'].includes(id)?4:3;
  assert.ok(text.includes('href="./media/'+id+'.mp4?v='+version+'"'));
  assert.ok(mp4.length>10000&&mp4.length<(version===4?4000000:2500000));
  assert.equal(mp4.toString('ascii',4,8),'ftyp');
  const proof=qa[i-1];
  assert.equal(proof.id,id);
  assert.equal(proof.bytes,mp4.length);
  assert.ok(proof.min_second_rms_dbfs>-50);
  assert.equal(createHash('sha256').update(mp4).digest('hex'),proof.sha256);
  const poster=await sharp(jpg).metadata();
  assert.equal(poster.format,'jpeg');
  assert.equal(poster.width,360);
  assert.equal(poster.height,640);
 }
}
if(origin===githubPromoOrigin){
 expected.push("tutorials");
 const tutorials=new URL('tutorials/',dir), tutorialHtml=await readFile(new URL('index.html',tutorials),'utf8');
 verifyLaunchLinks(tutorialHtml,1);
 const catalogue=JSON.parse(await readFile(new URL('catalog.json',tutorials),'utf8'));
 assert.equal(catalogue.source_revision,'3c1a71840bad1b4d156a02445e5b9309de6cea86');
 assert.equal(catalogue.ready,16);assert.equal(catalogue.total,16);
 assert.equal((tutorialHtml.match(/data-id="[0-9]{2}"/g)||[]).length,16);
 assert.ok(tutorialHtml.includes('https://anyminus.github.io/tutorials/')&&tutorialHtml.includes('https://elevenlabs.io/')&&tutorialHtml.includes('data-filter="collection"')&&tutorialHtml.includes('id="availability-title"'));
 assert.ok(!/\bautoplay(?:\s|=|>)/.test(tutorialHtml));
 assert.equal(catalogue.episodes.find(e=>e.id==='10').physical_device_verified,false);
 const verified=catalogue.episodes.filter(e=>e.status==='verified');
 assert.deepEqual(verified.map(e=>e.id),['01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16']);
 assert.deepEqual((await readdir(new URL('media/',tutorials))).sort(),verified.map(e=>e.id+'.mp4'));
 assert.deepEqual((await readdir(new URL('posters/',tutorials))).sort(),verified.map(e=>e.id+'.jpg'));
 for(const e of verified){
  for(const key of ['video','poster']){
   const b=await readFile(new URL(e[key],tutorials));assert.equal(b.length,e[key+'_bytes']);assert.equal(createHash('sha256').update(b).digest('hex'),e[key+'_sha256']);
   if(key==='video')assert.equal(b.toString('ascii',4,8),'ftyp');else assert.equal((await sharp(b).metadata()).format,'jpeg');
  }
  assert.ok(e.cues.every(c=>c.correlation>.65));
  assert.ok(tutorialHtml.includes('href="./'+e.video+'?v='+e.video_sha256.slice(0,12)+'"'));
 }
}
assert.deepEqual((await readdir(dir)).sort(),expected.sort());
for(const [attr,url] of [
  ['property="og:url"',origin],['property="og:image"',origin+'social-preview-v2.jpg'],
  ['property="og:image:secure_url"',origin+'social-preview-v2.jpg'],
  ['name="twitter:image"',origin+'social-preview-v2.jpg'],
])assert.ok(html.includes(`${attr} content="${url}"`),attr);
for(const page of [html,english]){
 if(origin!==githubPromoOrigin)assert.ok(!page.includes(githubPromoOrigin));
 for(const field of ['property="og:image"','property="og:image:secure_url"','name="twitter:image"']){
  assert.ok(page.includes(field+' content="'+origin+'social-preview-v2.jpg"'));
 }
}
for(const [k,v] of [['type','image/jpeg'],['width','1200'],['height','628']])assert.ok(html.includes(`property="og:image:${k}" content="${v}"`));
assert.deepEqual(await readFile(new URL('social-preview-v2.jpg',dir)),await readFile(new URL('banner-v1.jpg',dir)));
assert.ok(html.includes(`rel="canonical" href="${origin}"`));
for(const [name,width,height] of [['banner-v1.jpg',1200,628],['story-v1.jpg',1080,1920]]){const m=await sharp(new URL(name,dir).pathname).metadata();assert.equal(m.format,'jpeg');assert.equal(m.width,width);assert.equal(m.height,height);assert.ok((await stat(new URL(name,dir))).size<1500000);}
assert.equal(await readFile(new URL('brand.svg',dir),'utf8'),await readFile(new URL('../brand.svg',import.meta.url),'utf8'));
console.log('Root Pages package verified: exact logo, assets, canonical metadata, website launch links and inline videos.');

for(const page of [html,english]){
 assert.ok(!page.includes('metrikaConsent'));
 assert.equal(page.split('/assets/metrika.js?v=115422549').length,origin===cloudflareOrigin?2:1);
 assert.ok(!page.includes('mc.yandex.ru'));
}
await import('./test-languages.mjs');

const sandboxPage=await readFile(new URL('../dist/sandbox/index.html',import.meta.url),'utf8');
assert.ok(sandboxPage.includes('noindex,nofollow') && sandboxPage.includes('Теперь поют по Кругу!'));
assert.equal(sandboxPage,await readFile(new URL('../sandbox/index.html',import.meta.url),'utf8'));
