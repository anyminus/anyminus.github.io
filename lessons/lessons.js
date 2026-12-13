const byId=id=>document.getElementById(id);
const player=byId('player'), video=byId('lesson-video'), links=[...document.querySelectorAll('#lesson-list a')];
const filters=[...document.querySelectorAll('[data-filter]')], status=byId('lesson-status'), prev=byId('prev'), next=byId('next');
const lessons=links.map(link=>({link,...link.dataset}));
const title=byId('lesson-title'), detail=byId('lesson-detail'), meta=byId('lesson-meta'), copy=byId('copy-lesson');
let selected=-1, filter='all';
function announce(text=''){status.hidden=!text;status.textContent=text;}
function applyFilter(key){
  filter=key;
  let count=0;
  for(const entry of lessons){
    const show=key==='all'||entry.category===key;
    entry.link.parentElement.hidden=!show;
    if(show)count++;
  }
  for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.filter===key));
  byId('lesson-count').textContent=count+' '+(count===1?'урок':count>=2&&count<=4?'урока':'уроков');
}
function indexFromHash(){
  const m=location.hash.match(/^#urok-(\d{2})$/);
  return m?Math.max(0,lessons.findIndex(lesson=>lesson.id===m[1])):0;
}
function show(index,{historyEntry=false,focus=false}={}){
  const lesson=lessons[index];
  if(!lesson)return;
  if(historyEntry && location.hash!=='#urok-'+lesson.id)
    history.pushState(null,'','#urok-'+lesson.id);
  if(index!==selected){
    const old=selected;
    selected=index;
    if(old>=0||index!==0){
      video.pause();
      video.setAttribute('poster',lesson.poster);
      video.setAttribute('src',lesson.link.getAttribute('href'));
      video.load();
    }
    meta.textContent='УРОК '+lesson.id+' / '+lessons.length+' · '+lesson.seconds+' С'+(lesson.demo==='true'?' · ДЕМО':'');
    title.textContent=lesson.title;
    detail.textContent=lesson.detail;
    byId('open-video').setAttribute('href',lesson.link.getAttribute('href'));
    for(const entry of lessons){
      if(entry===lesson)entry.link.setAttribute('aria-current','true');
      else entry.link.removeAttribute('aria-current');
    }
    prev.disabled=index===0;
    next.disabled=index===lessons.length-1;
    announce();
  }
  if(historyEntry && filter!=='all' && filter!==lesson.category)applyFilter('all');
  if(focus){
    title.focus({preventScroll:true});
    player.scrollIntoView({block:'start',behavior:'instant'});
  }
}
for(const [index,entry] of lessons.entries()){
  entry.link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    show(index,{historyEntry:true,focus:true});
  });
}
for(const button of filters)button.addEventListener('click',()=>applyFilter(button.dataset.filter));
prev.addEventListener('click',()=>show(selected-1,{historyEntry:true}));
next.addEventListener('click',()=>show(selected+1,{historyEntry:true}));
window.addEventListener('hashchange',()=>{if(!location.hash||location.hash.startsWith('#urok-'))show(indexFromHash());});
window.addEventListener('popstate',()=>{if(!location.hash||location.hash.startsWith('#urok-'))show(indexFromHash());});
copy.addEventListener('click',async()=>{
  const link=new URL(location.href);
  link.hash='urok-'+lessons[selected].id;
  try{
    await navigator.clipboard.writeText(link.href);
    announce('Ссылка на урок скопирована.');
  }catch{
    history.replaceState(null,'',link.hash);
    announce('Ссылка на урок теперь в адресной строке.');
  }
});
video.addEventListener('error',()=>announce('Встроенный плеер не загрузил видео. Попробуйте открыть MP4.'));
show(indexFromHash());
applyFilter('all');
for(const id of ['filters','steps','copy-lesson'])byId(id).hidden=false;
