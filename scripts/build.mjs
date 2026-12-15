import {cp,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {publishLessons} from './lessons.mjs';
import {publishTutorials} from './tutorials.mjs';
import {getPromoOrigin,githubPromoOrigin} from './promo-origin.mjs';
const origin=getPromoOrigin();
const dir=new URL('../dist/',import.meta.url);await mkdir(dir,{recursive:true});
const brand=await readFile(new URL('../brand.svg',import.meta.url));
for(const name of ['promo.js','style.css','brand.svg','.nojekyll'])await copyFile(new URL('../'+name,import.meta.url),new URL(name,dir));
const template=await readFile(new URL('../index.html',import.meta.url),'utf8');
const canonicalFields=[
 ['property="og:url" content',''],['property="og:image" content','social-preview-v2.jpg'],
 ['property="og:image:secure_url" content','social-preview-v2.jpg'],
 ['name="twitter:image" content','social-preview-v2.jpg'],['rel="canonical" href',''],
];
let html=template;
for(const [attr,path] of canonicalFields){
 const from=`${attr}="${githubPromoOrigin}${path}"`;
 if(html.split(from).length!==2)throw new Error(`Expected one promo metadata field: ${attr}`);
 html=html.replace(from,`${attr}="${origin}${path}"`);
}
if(origin===githubPromoOrigin){
 const navClose='</nav><button id="language"';
 if(html.split(navClose).length!==2)throw new Error('Expected one main navigation');
 html=html.replace(navClose,'<a href="./lessons/" data-i="navLessons">Видеоуроки</a>'+navClose);
 await publishLessons(dir);
 const sing=new URL('sing/',dir);
 await cp(new URL('../sing/',import.meta.url),sing,{recursive:true});
 await copyFile(new URL('brand.svg',dir),new URL('media/brand.svg',sing));
 for(const id of ['01','03','07','10']){
   await copyFile(new URL('lessons/media/'+id+'.mp4',dir),new URL('media/'+id+'.mp4',sing));
 }
 await publishTutorials(dir);
}
await writeFile(new URL('index.html',dir),html);
// Draft artwork uses the exact approved logo master. No fabricated screenshot; final artwork needs owner review.
for(const [file,w,h,size,left,top] of [['banner-v1.jpg',1200,628,300,840,164],['story-v1.jpg',1080,1920,440,320,350]]){
 const vertical=h>w,mark=await sharp(brand).resize(size,size).png().toBuffer();
 const text=vertical?'<text x="540" y="930" text-anchor="middle" font-size="52">AnyMinus Karaoke</text><text x="540" y="1060" text-anchor="middle" font-size="86">Твой голос.</text><text x="540" y="1170" text-anchor="middle" font-size="86">Твоя сцена.</text><text x="540" y="1320" text-anchor="middle" font-size="40">Пой прямо в Telegram</text>':'<text x="64" y="115" font-size="34">AnyMinus Karaoke</text><text x="64" y="260" font-size="78">Твой голос.</text><text x="64" y="352" font-size="78">Твоя сцена.</text><text x="64" y="470" font-size="35">Пой прямо в Telegram</text>';
 const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#101019"/><stop offset="1" stop-color="#44216a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><g fill="#f7f4ff" font-family="DejaVu Sans,sans-serif" font-weight="700">'+text+'</g></svg>');
 await sharp(svg).composite([{input:mark,left,top}]).jpeg({quality:90}).toFile(new URL(file,dir).pathname);
}

// New preview URL invalidates image-address caches without changing the existing artwork.
await copyFile(new URL('banner-v1.jpg',dir),new URL('social-preview-v2.jpg',dir));
