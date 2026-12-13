const byId=id=>document.getElementById(id);
const dialog=byId('player'), video=byId('lesson-video'), links=[...document.querySelectorAll('.lesson a')];
const filters=[...document.querySelectorAll('[data-filter]')];
const find=byId('find'), erase=byId('erase'), status=byId('lesson-status'), prev=byId('prev'), next=byId('next');
const title=byId('lesson-title'), detail=byId('lesson-detail'), meta=byId('lesson-meta');
const lessons=links.map(link=>({link,...link.dataset})).sort((a,b)=>a.id.localeCompare(b.id));
let selected=-1, filter='all', lastTrigger=null, openedFromList=false, pendingNavigation=false;
const norm=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const plural=n=>n%10===1&&n%100!==11?'урок':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'урока':'уроков';
function announce(text=''){status.hidden=!text;status.textContent=text;}
function apply(){
  const words=norm(find.value).split(' ').filter(Boolean);
  let count=0;
  for(const entry of lessons){
    const show=(filter==='all'||entry.category===filter) && words.every(word=>norm([entry.title,entry.detail,entry.keywords,entry.id].join(' ')).includes(word));
    entry.link.closest('li').hidden=!show;
    if(show)count++;
  }
  for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  byId('lesson-count').textContent=count?count+' '+plural(count):'Уроки не найдены';
  byId('no-results').hidden=Boolean(count);
  erase.hidden=!find.value;
}
function indexFromHash(){
  const m=location.hash.match(/^#urok-(\d{2})$/);
  return m?lessons.findIndex(lesson=>lesson.id===m[1]):-1;
}
function play(){
  const result=video.play();
  if(result && typeof result.catch==='function')result.catch(()=>{});
}
function neighbor(offset){
  for(let i=selected+offset;i>=0&&i<lessons.length;i+=offset){
    if(filter==='all'||lessons[i].category===filter)return i;
  }
  return -1;
}
function show(index,{push=false,replace=false,autoplay=false}={}){
  const lesson=lessons[index];
  if(!lesson)return;
  if(push||replace){
    const hash='#urok-'+lesson.id;
    if(push){history.pushState({lessonModal:true},'',hash);openedFromList=true;}
    else history.replaceState(history.state,'',hash);
  }
  if(index!==selected){
    selected=index;
    video.pause();
    video.setAttribute('poster',lesson.poster);
    video.setAttribute('src',lesson.link.getAttribute('href'));
    video.load();
    meta.textContent='УРОК '+lesson.id+' · '+lesson.seconds+' С';
    title.textContent=lesson.title;
    detail.textContent=lesson.detail;
    byId('open-video').setAttribute('href',lesson.link.getAttribute('href'));
    for(const entry of lessons){
      if(entry===lesson)entry.link.setAttribute('aria-current','true');
      else entry.link.removeAttribute('aria-current');
    }
    prev.disabled=neighbor(-1)<0;
    next.disabled=neighbor(1)<0;
    announce();
  }
  if(!dialog.open){dialog.showModal();byId('close').focus();}
  if(autoplay)play();
}
function dismiss({navigate=true}={}){
  video.pause();
  if(dialog.open)dialog.close();
  if(navigate && indexFromHash()>=0){
    if(openedFromList && history.state?.lessonModal){
      pendingNavigation=true;
      history.back();
    }else{
      const noHash=new URL(location.href);noHash.hash='';
      history.replaceState(null,'',noHash);
    }
  }
  openedFromList=false;
  if(lastTrigger&&!lastTrigger.closest('li')?.hidden)lastTrigger.focus({preventScroll:true});
  else if(document.activeElement===document.body)byId('find').focus({preventScroll:true});
}
function route(){
  const index=indexFromHash();
  if(index>=0){
    openedFromList=Boolean(history.state?.lessonModal);
    show(index);
  }else if(dialog.open)dismiss({navigate:false});
  pendingNavigation=false;
}
if(typeof dialog.showModal==='function'){
  for(const [index,entry] of lessons.entries())entry.link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    if(pendingNavigation)return;
    lastTrigger=entry.link;
    show(index,{push:true,autoplay:true});
  });
  byId('start').addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    if(pendingNavigation)return;
    lastTrigger=event.currentTarget;
    if(filter!=='all'){filter='all';apply();}
    show(0,{push:true,autoplay:true});
  });
  byId('close').addEventListener('click',()=>dismiss());
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dismiss();});
  for(const [button,offset] of [[prev,-1],[next,1]])button.addEventListener('click',()=>show(neighbor(offset),{replace:true,autoplay:!video.paused}));
  addEventListener('hashchange',route);
  addEventListener('popstate',route);
  byId('copy-lesson').addEventListener('click',async()=>{
    const link=new URL(location.href);link.hash='urok-'+lessons[selected].id;
    try{await navigator.clipboard.writeText(link.href);announce('Ссылка на урок скопирована.');}
    catch{history.replaceState(history.state,'',link.hash);announce('Ссылка на урок уже в адресной строке.');}
  });
  video.addEventListener('error',()=>announce('Встроенный плеер не загрузил видео. Попробуйте открыть MP4.'));
  route();
}
for(const button of filters)button.addEventListener('click',()=>{filter=button.dataset.filter;apply();});
find.addEventListener('input',apply);
erase.addEventListener('click',()=>{find.value='';apply();find.focus();});
byId('reset').addEventListener('click',()=>{find.value='';filter='all';apply();find.focus();});
apply();
byId('catalog-tools').hidden=false;
