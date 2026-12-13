import {readFile,mkdir,copyFile,writeFile,stat} from 'node:fs/promises';
const source=new URL('../lessons/',import.meta.url);
const read=name=>readFile(new URL(name,source),'utf8');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function publishLessons(dir){
  const dest=new URL('lessons/',dir);
  for(const path of ['', 'media/', 'posters/'])await mkdir(new URL(path,dest),{recursive:true});
  const data=JSON.parse(await read('lessons.json'));
  if(data.length!==12||data.some((x,i)=>x.id!==String(i+1).padStart(2,'0')||!['start','sound','video'].includes(x.category)||!Number.isInteger(x.seconds)))throw new Error('Invalid AnyMinus lesson catalogue');
  const items=[];
  for(const x of data){
    const media='media/'+x.id+'.mp4', poster='posters/'+x.id+'.jpg';
    for(const path of [media,poster]){
      const asset=new URL(path,source);
      if((await stat(asset)).size<1000)throw new Error('Invalid lesson asset: '+path);
      await copyFile(asset,new URL(path,dest));
    }
    items.push('          <li><a href="./'+media+'" data-id="'+x.id+'" data-title="'+escape(x.title)+'" data-seconds="'+x.seconds+'" data-detail="'+escape(x.description)+'" data-category="'+x.category+'" data-poster="./'+poster+'" data-demo="'+Boolean(x.demo)+'"><span class="lesson-no">'+x.id+'</span><span class="lesson-name">'+escape(x.title)+'</span><span class="lesson-length">'+x.seconds+' с</span></a></li>');
  }
  const html=(await read('template.html')).replace('@@LESSONS@@',items.join('\n'));
  await writeFile(new URL('index.html',dest),html);
  for(const filename of ['lessons.css','lessons.js'])await copyFile(new URL(filename,source),new URL(filename,dest));
}
