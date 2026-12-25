// First-party, optional aggregate landing measurement. Never send identifiers or URLs.
(()=>{
 const origin=location.origin;
 if(!['https://anyminus.github.io','https://anyminus.ru'].includes(origin)||!['/','/en/','/vi/','/th/','/id/','/ms/','/fil/'].includes(location.pathname))return;
 const control=document.getElementById('landingAnalyticsConsent');if(!control)return;
 const key='anyminus-promo-analytics-v1';
 let viewed=false;
 try{control.checked=localStorage.getItem(key)==='yes'}catch{}
 function send(kind){
  if(!control.checked)return;
  void fetch('https://anyminus-demo-search-dev.demo-search.workers.dev/v1/promo/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
 }
 function view(){if(control.checked&&!viewed){viewed=true;send('view')}}
 control.addEventListener('change',()=>{try{localStorage.setItem(key,control.checked?'yes':'no')}catch{}view()});
 for(const a of document.querySelectorAll('a[href="https://t.me/anyminusbot?startapp=website"]'))a.addEventListener('click',()=>send('cta'));
 view();
})();
