function languageClient({dictionaries,media}){
 const root=document.documentElement,select=document.getElementById('languages'),pref='anyminus-language-v1';
 const valid=code=>Object.hasOwn(dictionaries,code);
 const device=()=>{
  for(const value of navigator.languages?.length?navigator.languages:[navigator.language]){
   const base=String(value).toLowerCase().split(/[-_]/)[0];
   const code=base==='in'?'id':base==='tl'?'fil':base;
   if(valid(code))return code;
  }
  return 'en';
 };
 let saved;
 try{saved=localStorage.getItem(pref)}catch{}
 const automatic=()=>valid(saved)?saved:device();
 const nodes=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_COMMENT);
 while(walker.nextNode()){
  const marker=walker.currentNode;
  if(marker.data.startsWith('tr:'))nodes.push([marker.nextSibling,marker.data.slice(3)]);
 }
 window.amWords=()=>dictionaries[root.lang];
 function apply(code){
  const d=dictionaries[code],ru=code==='ru',path=ru?'/':'/'+code+'/';
  select.value=code;
  select.querySelector('[value=auto]').textContent=d.auto;
  if(code!==root.lang){
   root.lang=code;
   for(const [node,key] of nodes)node.nodeValue=d[key];
   for(const attr of ['aria-label','alt','title']){
    const binding='data-tr-'+attr;
    for(const el of document.querySelectorAll('['+binding+']')){
     const prefix=attr==='alt'&&el.closest('.am-frame')?'AnyMinus · ':'';
     el.setAttribute(attr,prefix+d[el.getAttribute(binding)]);
    }
   }
   document.title=d.title;
   for(const m of document.querySelectorAll('meta[name=description],meta[property="og:description"],meta[name="twitter:description"]'))m.content=d.intro;
   for(const m of document.querySelectorAll('meta[property="og:title"],meta[property="og:image:alt"],meta[name="twitter:title"]'))m.content=d.title;
   const canonical=document.querySelector('link[hreflang="'+code+'"]').href;
   document.querySelector('link[rel=canonical]').href=canonical;
   document.querySelector('meta[property="og:url"]').content=canonical;
   const other=document.getElementById('alternateLang');
   other.href=ru?'/en/':'/';other.lang=ru?'en':'ru';
   for(const a of document.querySelectorAll('a[href^="/terms/"]:not([lang])'))a.href=(ru?'/terms/':'/terms/en/')+a.hash;
   for(const attr of ['src','poster','data-live']){
    const binding='data-file-'+attr;
    for(const el of document.querySelectorAll('['+binding+']')){
     const file=el.getAttribute(binding),url='/assets/media/'+(ru?file:'live/en/'+media[file]);
     if(el.getAttribute(attr)!==url)el.setAttribute(attr,url);
    }
   }
   const share=document.querySelector('video[data-file-poster="share.jpg"]');
   if(ru)share.removeAttribute('data-live');else share.dataset.live='/assets/media/live/en/share.mp4?v=clean1';
   for(const v of document.querySelectorAll('video.live-screen[src]')){
    if(v.getAttribute('src')!==v.dataset.live){v.pause();v.removeAttribute('src');v.load()}
   }
   document.dispatchEvent(new Event('anyminus-language'));
  }
  if(location.pathname!==path)history.replaceState(history.state,'',path+location.search+location.hash);
 }
 function choose(value){
  saved=value==='auto'?null:value;
  try{if(saved)localStorage.setItem(pref,saved);else localStorage.removeItem(pref)}catch{}
  apply(automatic());
 }
 select.onchange=()=>choose(select.value);
 document.getElementById('alternateLang').onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();choose(e.currentTarget.lang);
 };
 const direct=location.pathname.split('/')[1];
 apply(valid(direct)?direct:automatic());
}
