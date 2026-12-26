import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

// Technical exports only; no logo redraw. The canonical SVG is the media-kit v1.2 source.
const source=await readFile(new URL('../public/icons/logo-v1.2.svg',import.meta.url));
const sha=createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex');
if(sha!=='0968e90b6ef3d376db4b12aa92cca4ad8d865adf')throw Error('Unapproved logo source; consult Brandbook and Media Kit.');
const svg=source.toString('utf8');
const body=svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'));
const iconBase='#101019';
const glowDefs="<defs><radialGradient id=\"amIconGlowA\" cx=\"0%\" cy=\"0%\" r=\"60%\"><stop stop-color=\"#8837F8\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#8837F8\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"amIconGlowB\" cx=\"100%\" cy=\"100%\" r=\"60%\"><stop stop-color=\"#8837F8\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#8837F8\" stop-opacity=\"0\"/></radialGradient></defs>";
const paths=[...new Set([...svg.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]))];
const args=process.argv.slice(2),masterIndex=args.indexOf('--master');
const master=masterIndex>=0?await readFile(resolve(args[masterIndex+1]||'')):null;
if(master){const m=await sharp(master).metadata();if(m.format!=='png'||m.width!==1024||m.height!==1024||m.hasAlpha)throw Error('Expected the approved opaque 1024px PNG master.');const px=await sharp(master).extract({left:1023,top:0,width:1,height:1}).removeAlpha().raw().toBuffer();if(px[0]!==16||px[1]!==16||px[2]!==25)throw Error('Old or incorrect icon background; use approved v1.3 PNG.');}
const web=resolve('public/icons'),out=resolve('generated-icons');
async function put(file,data){await mkdir(dirname(file),{recursive:true});await writeFile(file,data);}
// Exact square composition used in the icon pack. Maskable and adaptive variants
// enlarge only the clear space, leaving the original shape and gradients intact.
function square(size,frac=.72,bg=iconBase,mono=false,backgroundOnly=false){
 const extent=794/frac,x=630.66666667-extent/2,y=627-extent/2;
 const content=backgroundOnly?'':mono?paths.map(d=>`<path d="${d}" fill="white"/>`).join(''):body;
 const background=bg?glowDefs+[bg,'url(#amIconGlowA)','url(#amIconGlowB)'].map(color=>`<rect x="${x}" y="${y}" width="${extent}" height="${extent}" fill="${color}"/>`).join(''):'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${extent} ${extent}" width="${size}" height="${size}">${background}${content}</svg>`;
}
async function png(size,{frac=.72,bg=iconBase,mono=false,primary=false,backgroundOnly=false}={}){
 if(primary&&master){if(size===1024)return master;return sharp(master).resize(size,size).removeAlpha().png().toBuffer();}
 let image=sharp(Buffer.from(square(size,frac,bg,mono,backgroundOnly)));if(bg)image=image.flatten({background:bg}).removeAlpha();
 return image.png().toBuffer();
}
async function exportPng(root,name,size,options){await put(resolve(root,name),await png(size,options));}
async function ico(sizes){const images=await Promise.all(sizes.map(n=>png(n,{primary:true})));const head=Buffer.alloc(6+16*sizes.length);head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4);let offset=head.length;for(let i=0;i<sizes.length;i++){const pos=6+16*i,n=sizes[i];head[pos]=head[pos+1]=n===256?0:n;head.writeUInt16LE(1,pos+4);head.writeUInt16LE(32,pos+6);head.writeUInt32LE(images[i].length,pos+8);head.writeUInt32LE(offset,pos+12);offset+=images[i].length;}return Buffer.concat([head,...images]);}
const checkedIcon=await readFile(new URL('../src/brand/app-icon-v1.3.svg',import.meta.url),'utf8');
if(checkedIcon!==square(1024))throw Error('App icon master diverges from official generator');
await put(resolve(web,'generated/favicon.svg'),checkedIcon);
await put(resolve(web,'generated/transparent.svg'),square(1024,.72,null));
for(const n of [16,32,48,64,96,128,144,152,180,192,256,384,512,1024])await exportPng(web,`generated/icon-${n}.png`,n,{primary:true});
for(const n of [192,512])await exportPng(web,`generated/maskable-${n}.png`,n,{frac:.62});
await put(resolve(web,'generated/favicon.ico'),await ico([16,32,48,64,128,256]));
