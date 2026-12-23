(()=>{
 if(location.origin!=='https://anyminus.ru')return;
 const control=document.getElementById('metrikaConsent');
 if(!control)return;
 const key='anyminus-metrika-115422549-v1';
 const src='https://mc.yandex.ru/metrika/tag.js?id=115422549';
 let active=false;
 function sync(){
  if(active===control.checked)return;
  active=control.checked;
  if(!active){
   window.ym(115422549,'destruct');
   return;
  }
  if(!window.ym){
   window.ym=function(){(window.ym.a ||= []).push(arguments)};
   window.ym.l=Date.now();
  }
  if(!Array.from(document.scripts).some(s=>s.src===src)){
   const script=document.createElement('script');
   script.async=true;
   script.src=src;
   document.head.append(script);
  }
  window.ym(115422549,'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});
 }
 function restore(){
  control.checked=false;
  try{control.checked=localStorage.getItem(key)==='yes'}catch{}
  sync();
 }
 control.addEventListener('change',()=>{
  try{localStorage.setItem(key,control.checked?'yes':'no')}catch{}
  sync();
 });
 window.addEventListener('storage',e=>{if(!e.key||e.key===key)restore()});
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
 restore();
})();
