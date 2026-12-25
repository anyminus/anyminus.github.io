'use strict';
(()=>{
 const clips=[...document.querySelectorAll('video.live-screen')],buttons=[...document.querySelectorAll('[data-live-sound]')],areas=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let sound=false,manual=false;
 const selected=v=>{if(v.closest('.device'))return v.closest('.shot')?.getAttribute('aria-hidden')!=='true';const deck=v.closest('.deck-item');return !deck||deck.getAttribute('aria-pressed')==='true'};
 const area=v=>v.closest('.pin,.studio');
 function sync(){
  let audible=false;
  for(const v of clips){
   const active=v.hasAttribute("data-live")&&!document.hidden&&!document.querySelector('dialog[open]')&&areas.get(area(v))&&selected(v);
   v.muted=!sound||audible||!active;
   if(active&&!v.muted)audible=true;
   if(active&&(!reduced.matches||manual)){
    if(!v.hasAttribute('src')){v.src=v.dataset.live;v.load()}
    v.play().catch(()=>{});
   }else{v.pause();v.muted=true}
  }
  for(const b of buttons){b.setAttribute('aria-pressed',String(sound));b.textContent=sound?window.amWords().mute:window.amWords().hear}
 }
 const io=new IntersectionObserver(entries=>{for(const e of entries)areas.set(e.target,e.isIntersecting);sync()},{threshold:.2});
 for(const a of new Set(clips.map(area)))if(a){areas.set(a,false);io.observe(a)}
 const observer=new MutationObserver(sync);
 for(const v of clips)observer.observe(v.closest('.shot')||v,{attributes:true,attributeFilter:['aria-hidden']});
 for(const b of document.querySelectorAll('.deck-item'))observer.observe(b,{attributes:true,attributeFilter:['aria-pressed']});
 observer.observe(document.querySelector('dialog'),{attributes:true,attributeFilter:['open']});
 for(const b of buttons)b.addEventListener('click',()=>{manual=true;sound=!sound;if(sound)document.dispatchEvent(new Event('anyminus-live-sound'));sync()});
 document.addEventListener('anyminus-synth-sound',()=>{sound=false;sync()});
 document.addEventListener('anyminus-language',sync);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
})();
