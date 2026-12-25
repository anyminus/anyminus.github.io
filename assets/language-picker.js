(()=>{
 const source=document.getElementById('languages');
 const picker=document.getElementById('language-picker');
 const trigger=picker.querySelector('button');
 const panel=document.getElementById('language-options');
 const compact=matchMedia('(max-width:960px)');

 const items=Array.from(source.options,option=>{
  const button=document.createElement('button');
  button.type='button';
  button.lang=option.lang;
  button.setAttribute('role','menuitemradio');
  button.tabIndex=-1;
  button.onclick=()=>{
   source.value=option.value;
   source.dispatchEvent(new Event('change',{bubbles:true}));
   refresh();
   close(true);
  };
  panel.append(button);
  return button;
 });
 function refresh(){
  trigger.querySelector('span').textContent=source.value.toUpperCase();
  trigger.setAttribute('aria-label',source.getAttribute('aria-label')+' · '+source.selectedOptions[0].textContent);
  items.forEach((button,i)=>{
   const option=source.options[i];
   button.textContent=option.textContent;
   button.setAttribute('aria-checked',String(option.selected));
  });
 }
 function close(restore=false){
  panel.hidden=true;
  trigger.setAttribute('aria-expanded','false');
  if(restore)trigger.focus({preventScroll:true});
 }
 function open(){
  refresh();
  panel.hidden=false;
  trigger.setAttribute('aria-expanded','true');
  items[source.selectedIndex].focus({preventScroll:true});
  const active=items[source.selectedIndex];
  panel.scrollTop=Math.max(0,active.offsetTop+active.offsetHeight-panel.clientHeight);
 }
 function place(){
  close();
  if(compact.matches)document.getElementById('burger').before(picker);
  else document.getElementById('menu').append(picker);
 }
 trigger.onclick=()=>panel.hidden?open():close();
 trigger.onkeydown=e=>{
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open()}
 };
 panel.onkeydown=e=>{
  const i=items.indexOf(e.target),n=items.length;
  const next={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key];
  if(typeof next==='number'){e.preventDefault();items[next].focus()}
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close(true)});
 document.addEventListener('pointerdown',e=>{if(!picker.contains(e.target))close()});
 picker.addEventListener('focusout',e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))close()});
 document.addEventListener('anyminus-language',refresh);
 compact.addEventListener('change',place);
 place();refresh();
 source.hidden=true;trigger.hidden=false;
})();
