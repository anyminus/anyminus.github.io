import {readFile,mkdir,copyFile,writeFile,stat} from 'node:fs/promises';
const source=new URL('../lessons/',import.meta.url);
const read=name=>readFile(new URL(name,source),'utf8');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topics=[
 ['start','Песни и текст','<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>'],
 ['sound','Звук и голос','<path d="M4 20V4m8 16V4m8 16V4M2 9h4m4 6h4m4-8h4"/>'],
 ['video','Запись и видео','<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>']
];
const tail='?v=2';
export async function publishLessons(dir){
 const dest=new URL('lessons/',dir);
 for(const path of ['', 'media/', 'posters/'])await mkdir(new URL(path,dest),{recursive:true});
 const data=JSON.parse(await read('lessons.json'));
 if(data.length!==12||data.some((x,i)=>x.id!==String(i+1).padStart(2,'0')||!topics.some(t=>t[0]===x.category)||!Number.isInteger(x.seconds)))throw new Error('Invalid AnyMinus lesson catalogue');
 const items=new Map(topics.map(([k])=>[k,[]]));
 for(const x of data){
  const media='media/'+x.id+'.mp4', poster='posters/'+x.id+'.jpg';
  for(const path of [media,poster]){
   const asset=new URL(path,source);
   if((await stat(asset)).size<1000)throw new Error('Invalid lesson asset: '+path);
   await copyFile(asset,new URL(path,dest));
  }
  items.get(x.category).push('<li class="lesson"><a href="./'+media+tail+'" data-id="'+x.id+'" data-title="'+escape(x.title)+'" data-seconds="'+x.seconds+'" data-detail="'+escape(x.description)+'" data-category="'+x.category+'" data-poster="./'+poster+tail+'" data-keywords="'+escape(x.keywords||'')+'"><span class="lesson-no">'+x.id+'</span><span class="lesson-name">'+escape(x.title)+'</span><span class="lesson-length">'+x.seconds+' с</span><span class="play-sign" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.5v9l7-4.5-7-4.5Z"/></svg></span></a></li>');
 }
 const groups=topics.map(([key,title,icon])=>'<section class="group" data-group="'+key+'" aria-labelledby="group-'+key+'"><header class="group-head"><span class="group-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">'+icon+'</svg></span><h2 id="group-'+key+'">'+title+'</h2><p class="group-count">'+items.get(key).length+' уроков</p></header><ol>'+items.get(key).join('\n')+'</ol></section>');
 const html=(await read('template.html')).replace('@@LESSONS@@',groups.join('\n'));
 await writeFile(new URL('index.html',dest),html);
 for(const filename of ['lessons.css','lessons.js'])await copyFile(new URL(filename,source),new URL(filename,dest));
}
