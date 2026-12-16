import {readFile,mkdir,writeFile} from 'node:fs/promises';
export async function publishEnglish(dir,origin){
 const receipt=JSON.parse(await readFile(new URL('../assets/media/live/en/receipt.json',import.meta.url),'utf8'));
 if(receipt.lang!=='en'||!receipt.title.includes('Bobby Helms'))throw Error('English capture source mismatch');
 let html=await readFile(new URL('../en/index.html',import.meta.url),'utf8');
 for(const [attr,path] of [['property="og:url" content','en/'],['property="og:image" content','social-preview-v2.jpg'],['property="og:image:secure_url" content','social-preview-v2.jpg'],['name="twitter:image" content','social-preview-v2.jpg'],['rel="canonical" href','en/']]){
  html=html.replace(attr+'="https://anyminus.github.io/'+path+'"',attr+'="'+origin+path+'"');
 }
 await mkdir(new URL('en/',dir),{recursive:true});
 await writeFile(new URL('en/index.html',dir),html);
}
