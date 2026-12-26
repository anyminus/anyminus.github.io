const steps = [
 ['search','Что споём сегодня?','Введите название песни или имя артиста. Откройте нужную версию трека.',
 'What will you sing?','Search by song or artist, then open the version you want to sing.'],
 ['create','Создайте караоке','Если караоке уже готово, нажмите ▶. Иначе войдите в аккаунт и нажмите «Создать караоке», если кнопка доступна.',
 'Create a karaoke track','Tap ▶ to play a ready track. Otherwise, sign in and tap Create karaoke when available.'],
 ['words','Следите за строкой','В песнях с синхронизацией текущая строка подсвечивается. Нажмите на шкалу, чтобы повторить сложное место.',
 'Follow the lyrics','For songs with synced lyrics, the current line lights up. Tap the progress bar to practise a tricky part.'],
 ['mix','Спойте своим голосом','Убавьте голос артиста в микшере. Оставьте голос для подсказки или уберите до нуля, чтобы петь под минус.',
 'Make it your own','Turn down the singer in the mixer. Keep a little of the vocal as a guide or turn it down to zero to sing solo.'],
 ['tune','Подберите тональность','Кнопкой «−» опустите тональность, а кнопкой «+» поднимите. Снизьте скорость, чтобы разучить сложный куплет.',
 'Find your key','Tap − to lower the key or + to raise it. Slow the song down to practise a tricky verse.'],
 ['favourite','Соберите любимые песни','Нажмите сердечко на карточке трека, чтобы добавить его в «Любимое». Кнопка вверху справа отправит ссылку друзьям.',
 'Save your favourites','Tap the heart on a song to add it to Favourites. Use the share button next to the heart to send a link to friends.'],
 ['camera','Запишите выступление','Нажмите «Записать видео» в плеере. Разрешите доступ к камере и микрофону, проверьте кадр и нажмите красную кнопку.',
 'Record a performance','Tap Record video in the player. Allow camera and microphone access, check the framing and tap the red button.'],
 ['effects','Добавьте объём','Откройте настройки звука в режиме записи. Добавьте немного реверберации для объёма или эхо для повтора фраз.',
 'Shape your sound','Open sound settings in recording mode. Adjust the volume of your voice and backing track separately, or turn on lyrics for the video.'],
 ['save','Сохраните лучший дубль','Посмотрите запись, сохраните видео на устройство или нажмите «Поделиться», чтобы отправить его друзьям.',
 'Keep your best take','Watch the recording, save the video to your device or tap Share to send it to friends.']
]

export function showTour(language, findSong, base) {
 const ru = language === 'ru'
 const t = (a,b) => ru ? a : b
 const dialog = document.createElement('dialog')
 dialog.className = 'amTour'
 dialog.lang = ru ? 'ru' : 'en'
 dialog.setAttribute('aria-labelledby','tourTitle')
 dialog.innerHTML = `
 <div class="tourStage">
   <div class="tourPhone"><video autoplay muted playsinline loop disablepictureinpicture></video></div>
 </div>
 <div class="tourBody">
   <div aria-live="polite" aria-atomic="true"><h2 id="tourTitle"></h2><p></p></div>
   <div class="tourDots"></div>
   <button class="tourAction"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg>${t('Спеть караоке','Sing a song')}</button>
 </div>`
 const get = selector => dialog.querySelector(selector)
 const video = get('video')
 let index = 0
 video.muted = true
 video.addEventListener('click',()=>{if(video.paused) void video.play().catch(()=>{})})
 const dots = steps.map((step,i) => {
   const dot = document.createElement('button')
   dot.setAttribute('aria-label', (i+1)+' / '+steps.length+' '+step[ru?1:3])
   dot.onclick = () => render(i)
   get('.tourDots').append(dot)
   return dot
 })
 function render(i) {
   index = Math.max(0,Math.min(i,steps.length-1))
   const last = index===steps.length-1
   const action = get('.tourAction')
   action.querySelector('svg').style.display = last ? 'block' : 'none'
   action.lastChild.nodeValue = last ? t('Спеть караоке','Sing a song') : t('Далее','Next')
   const [id,title,body,enTitle,enBody] = steps[index]
   get('h2').textContent = t(title,enTitle)
   get('p').textContent = t(body,enBody)
   dots.forEach((dot,j) => dot.setAttribute('aria-current',String(j===index)))
   video.pause()
   const english = {create:'create',camera:'camera',effects:'effects',save:'share'}
   const clip = !ru ? 'en/'+(english[id] || 'player') : id==='tune'?'mix':id==='favourite'?'create':id
   const mp4 = base+'tour/'+clip+'.mp4'
   const webm = base+'tour/'+clip+'.webm'
   const vp9 = video.canPlayType('video/webm; codecs="vp9"')
   video.onerror = () => {
     if (!vp9 || video.getAttribute('src') !== mp4) return
     video.src = webm
     void video.play().catch(()=>{})
   }
   video.src = vp9 && !video.canPlayType('video/mp4; codecs="avc1.64001f"') ? webm : mp4
   video.setAttribute('aria-label',t(title,enTitle))
   dialog.dataset.step = id
   void video.play().catch(()=>{})
 }
 dialog.oncancel = event => event.preventDefault()
 get('.tourAction').onclick = () => {
   if(index < steps.length-1) return render(index+1)
   dialog.close(); findSong() }
 dialog.onkeydown = e => {
   if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
     e.preventDefault()
     render(index+(e.key==='ArrowRight'?1:-1))
   }
 }
 let start
 let ignoreClickUntil = 0
 dialog.addEventListener('pointerdown', e => {
   start = e.isPrimary && e.button===0 ? {x:e.clientX,y:e.clientY,id:e.pointerId}:null
   if(start && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId)
 })
 dialog.addEventListener('pointercancel',()=>{start=null})
 dialog.addEventListener('pointerup',e=>{
   if(!start || e.pointerId!==start.id) return
   const dx=e.clientX-start.x, dy=e.clientY-start.y
   start=null
   if(Math.abs(dx)<32 || Math.abs(dx)<1.35*Math.abs(dy)) return
   ignoreClickUntil=performance.now()+320
   render(index+(dx<0?1:-1))
 })
 dialog.addEventListener('click',e=>{
   if(e.detail && performance.now()<ignoreClickUntil){
     e.preventDefault()
     e.stopImmediatePropagation()
   }
 },true)
 const leave = () => dialog.close()
 window.addEventListener('hashchange',leave)
 dialog.onclose = () => {
   window.removeEventListener('hashchange',leave)
   video.pause()
   video.onerror = null
   video.removeAttribute('src')
   video.load()
   dialog.remove()
 }
 document.body.append(dialog)
 dialog.showModal()
 dialog.focus({preventScroll:true})
 render(0)
}
