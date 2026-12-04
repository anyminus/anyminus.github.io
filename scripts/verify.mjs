import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import sharp from 'sharp';
const dir=new URL('../dist/',import.meta.url);
const expected=['.nojekyll','banner-v1.jpg','brand.svg','index.html','promo.js','social-preview-v2.jpg','story-v1.jpg','style.css'];
assert.deepEqual((await readdir(dir)).sort(),expected.sort());
const html=await readFile(new URL('index.html',dir),'utf8'),js=await readFile(new URL('promo.js',dir),'utf8');
assert.ok(html.includes('property="og:image" content="https://anyminus.github.io/social-preview-v2.jpg"'));
for(const [k,v] of [['type','image/jpeg'],['width','1200'],['height','628']])assert.ok(html.includes(`property="og:image:${k}" content="${v}"`));
assert.ok(html.includes('name="twitter:image" content="https://anyminus.github.io/social-preview-v2.jpg"'));
assert.deepEqual(await readFile(new URL('social-preview-v2.jpg',dir)),await readFile(new URL('banner-v1.jpg',dir)));
assert.ok(html.includes('rel="canonical" href="https://anyminus.github.io/"'));
assert.ok(html.includes('https://t.me/anyminusbot?startapp'));
assert.ok(html.includes('id="analyticsConsent" type="checkbox"')&&!html.includes('id="analyticsConsent" type="checkbox" checked'));
assert.ok(js.includes("credentials:'omit'")&&js.includes("referrerPolicy:'no-referrer'")&&js.includes('promo_v1'));
for(const [name,width,height] of [['banner-v1.jpg',1200,628],['story-v1.jpg',1080,1920]]){const m=await sharp(new URL(name,dir).pathname).metadata();assert.equal(m.format,'jpeg');assert.equal(m.width,width);assert.equal(m.height,height);assert.ok((await stat(new URL(name,dir))).size<1500000);}
assert.equal(await readFile(new URL('brand.svg',dir),'utf8'),await readFile(new URL('../brand.svg',import.meta.url),'utf8'));
console.log('Root Pages package verified: exact logo, assets, canonical metadata, CTA and consent defaults.');
