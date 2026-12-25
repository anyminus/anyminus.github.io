import {readFile, mkdir, writeFile} from 'node:fs/promises';
const names={ru:'Русский',en:'English',id:'Bahasa Indonesia',ms:'Bahasa Melayu',vi:'Tiếng Việt',fil:'Filipino',th:'ไทย'};
const codes=Object.keys(names);
const route=code=>code==='ru'?'/':'/'+code+'/';
const esc=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const media={
 'track.jpg':'track.jpg','live/ru/player.mp4?v=2':'player.mp4',
 'live/ru/player.jpg?v=2':'player.jpg','live/ru/player.jpg':'player.jpg',
 '07.mp4?v=4':'camera.mp4?v=clean1','07-poster.jpg?v=4':'camera.jpg?v=clean1',
 'effects.jpg':'effects.jpg?v=clean1','share.jpg':'share.jpg?v=clean1'
};
export async function publishLocales(dir,origin){
 const get=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
 const cloud=origin==='https://anyminus.ru/';
 let template=(await get('index.html')).replaceAll('https://anyminus.github.io/',origin);
 template=template.replace('{{notice}}',cloud?'<p><a href="{{termsPath}}#cookies">{{metrika}}</a></p>':'');
 if(cloud)template=template.replace('</head>','<script defer src="/assets/metrika.js?v=115422549"></script></head>');
 const alternates=codes.map(c=>'<link rel="alternate" hreflang="'+c+'" href="'+origin+route(c).slice(1)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+origin+'">';
 const dictionaries={};
 for(const c of codes){
  const d=JSON.parse(await get('locales/'+c+'.json'));
  if(Object.keys(dictionaries.ru||d).sort().join()!==Object.keys(d).sort().join())throw Error('Locale key mismatch: '+c);
  for(const [k,v] of Object.entries(d))if(typeof v!=='string'||!v.trim())throw Error(c+': '+k);
  dictionaries[c]=d;
 }
 const source=await get('scripts/language-client.js');
 const payload={dictionaries,media};
 await writeFile(new URL('assets/languages.js',dir),'('+source.trim()+')('+JSON.stringify(payload)+');');
 // Mark text nodes and attributes separately so videos, sliders and listeners survive a switch.
 template=template.replace(/(aria-label|alt|title)="([^"]*?)\{\{(\w+)\}\}"/g,'$& data-tr-$1="$3"')
  .replace(/(src|poster|data-live)="\/assets\/media\/([^"]+)"/g,(all,attr,file)=>Object.hasOwn(media,file)?all+' data-file-'+attr+'="'+file+'"':all)
  .replace(/>\{\{(\w+)\}\}/g,(all,k)=>k in dictionaries.ru && k!=='title'?'> <!--tr:'+k+'-->{{'+k+'}}':all)
  .replaceAll('> <!--tr:', '><!--tr:');
 for(const c of codes){
  const ru=c==='ru',d=dictionaries[c];
  const options=codes.map(key=>'<option lang="'+key+'" value="'+key+'"'+(key===c?' selected':'')+'>'+names[key]+'</option>').join('')+'<option value="auto">'+esc(d.auto)+'</option>';
  const fields={locale:c,path:route(c).slice(1),termsPath:ru?'/terms/':'/terms/en/',other:ru?'en':'ru',alternate:ru?'/en/':'/',options,alternates,shareSource:ru?'':'data-live="/assets/media/live/en/share.mp4?v=clean1"'};
  let page=template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
   if(Object.hasOwn(fields,key))return fields[key];
   if(!Object.hasOwn(d,key))throw Error('Missing translation: '+c+'/'+key);
   return esc(d[key]);
  });
  if(!ru)page=page.replace(/(src|poster|data-live)="\/assets\/media\/([^"]+)"/g,(all,attr,file)=>Object.hasOwn(media,file)?attr+'="/assets/media/live/en/'+media[file]+'"':all);
  const target=new URL(route(c).slice(1),dir);
  await mkdir(target,{recursive:true});
  await writeFile(new URL('index.html',target),page);
 }
}
