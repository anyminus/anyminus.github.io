import {getPromoOrigin,githubPromoOrigin} from './promo-origin.mjs';
import {readFile,mkdir,copyFile,writeFile,stat} from 'node:fs/promises';
const source=new URL('../lessons/',import.meta.url);
const read=name=>readFile(new URL(name,source),'utf8');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topics={start:'Песни и текст',sound:'Звук и голос',video:'Запись и видео'};
export async function publishLessons(dir){
 const dest=new URL('lessons/',dir);
 for(const path of ['', 'media/', 'posters/'])await mkdir(new URL(path,dest),{recursive:true});
 const data=JSON.parse(await read('lessons.json'));
 if(data.length!==12||data.some((x,i)=>x.id!==String(i+1).padStart(2,'0')||!Object.hasOwn(topics,x.category)||!Number.isInteger(x.seconds)))throw new Error('Invalid AnyMinus lesson catalogue');
 const items=[];
 for(const x of data){
  const tail='?v='+(['07','08','09','10'].includes(x.id)?4:3);
  const media='media/'+x.id+'.mp4', poster='posters/'+x.id+'.jpg';
  for(const path of [media,poster]){
   const asset=new URL(path,source);
   if((await stat(asset)).size<1000)throw new Error('Invalid lesson asset: '+path);
   await copyFile(asset,new URL(path,dest));
  }
  items.push('<li class="lesson"><a href="./'+media+tail+'" data-id="'+x.id+'" data-title="'+escape(x.title)+'" data-seconds="'+x.seconds+'" data-detail="'+escape(x.description)+'" data-category="'+x.category+'" data-poster="./'+poster+tail+'" data-keywords="'+escape(x.keywords||'')+'"><span class="lesson-no">'+x.id+'</span><span class="lesson-name">'+escape(x.title)+'</span><span class="lesson-category">'+topics[x.category]+'</span><span class="lesson-length">'+x.seconds+' с</span><span class="play-sign" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.5v9l7-4.5-7-4.5Z"/></svg></span></a></li>');
 }
 const html=(await read('template.html')).replaceAll(githubPromoOrigin,getPromoOrigin()).replace('@@LESSONS@@',items.join('\n'));
 await writeFile(new URL('index.html',dest),html);
 for(const filename of ['lessons.css','lessons.js'])await copyFile(new URL(filename,source),new URL(filename,dest));
}
