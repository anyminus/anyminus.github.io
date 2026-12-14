import {readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sourceSha='3c1a71840bad1b4d156a02445e5b9309de6cea86';
const source=new URL('../tutorials/',import.meta.url);
const assetRoot=process.env.TUTORIALS_SOURCE_DIR?pathToFileURL(resolve(process.env.TUTORIALS_SOURCE_DIR)+'/'):null;
const read=async name=>{
 if(assetRoot)return readFile(new URL(name,assetRoot));
 const response=await fetch('https://raw.githubusercontent.com/anyminus/app/'+sourceSha+'/'+name,{signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error('Tutorial asset fetch failed: '+name+' '+response.status);
 return Buffer.from(await response.arrayBuffer());
};
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topics={'Начало':['start','Песни'],'Плеер':['sound','Плеер'],'Запись':['video','Запись'],'Экспорт':['export','Экспорт'],'Коллекция':['collection','Коллекция']};
export async function publishTutorials(dir){
 const dest=new URL('tutorials/',dir);
 for(const folder of ['', 'media/', 'posters/'])await mkdir(new URL(folder,dest),{recursive:true});
 const catalogue=JSON.parse(await read('catalog.json'));
 if(catalogue.ready!==16||catalogue.total!==16||catalogue.source_run!==49192389304||catalogue.source_artifact!==16709087047||catalogue.attribution!=='elevenlabs.io'||catalogue.episodes.length!==16)throw Error('Unexpected public tutorial source');
 const rows=[],ready=catalogue.episodes.filter(x=>x.status==='verified');
 if(ready.map(x=>x.id).join(',')!=='01,02,03,04,05,06,07,08,09,10,11,12,13,14,15,16')throw Error('Unexpected tutorial IDs');
 for(const x of ready){
  if(!Object.hasOwn(topics,x.category)||!x.cues.length||x.cues.some(c=>c.correlation<=.65)||x.frames!==Math.round(x.duration*60))throw Error('Unverified clip '+x.id);
  for(const [key,ext,folder] of [['video','mp4','media'],['poster','jpg','posters']]){
   const file=folder+'/'+x.id+'.'+ext;
   if(x[key]!==file)throw Error('Unexpected path '+file);
   const asset=await read(file);
   if(asset.length!==x[key+'_bytes']||createHash('sha256').update(asset).digest('hex')!==x[key+'_sha256'])throw Error('Media hash mismatch '+file);
   await writeFile(new URL(file,dest),asset);
  }
  const [category,label]=topics[x.category],desc=x.cues.map(c=>c.speech).join(' '),tail='?v='+x.video_sha256.slice(0,12);
  rows.push('<li class="lesson"><a href="./'+x.video+tail+'" data-id="'+x.id+'" data-title="'+escape(x.name)+'" data-seconds="'+Math.round(x.duration)+'" data-detail="'+escape(desc)+'" data-category="'+category+'" data-poster="./'+x.poster+tail+'" data-keywords="'+escape(desc)+'"><span class="lesson-no">'+x.id+'</span><span class="lesson-name">'+escape(x.name)+'</span><span class="lesson-category">'+label+'</span><span class="lesson-length">'+Math.round(x.duration)+' с</span><span class="play-sign" aria-hidden="true"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M3 3l10 5-10 5z"/></svg></span></a></li>');
 }
 const first=ready[0].video_sha256.slice(0,12);
 const template=await readFile(new URL('template.html',source),'utf8');
 await writeFile(new URL('index.html',dest),template.replace('@@LESSONS@@',rows.join('\n')).replaceAll('./media/01.mp4?v=1','./media/01.mp4?v='+first));
 for(const name of ['tutorials.css','tutorials.js'])await copyFile(new URL(name,source),new URL(name,dest));
 await writeFile(new URL('catalog.json',dest),JSON.stringify({source_revision:sourceSha,...catalogue},null,2));
}
