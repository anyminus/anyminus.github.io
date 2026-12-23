(()=>{
 if(location.origin!=='https://anyminus.ru')return;
 const src='https://mc.yandex.ru/metrika/tag.js?id=115422549';
 if(Array.from(document.scripts).some(s=>s.src===src))return;
 if(!window.ym){
  window.ym=function(){(window.ym.a ||= []).push(arguments)};
  window.ym.l=Date.now();
 }
 const script=document.createElement('script');
 script.async=true;
 script.src=src;
 document.head.append(script);
window.ym(115422549,'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});
})();
