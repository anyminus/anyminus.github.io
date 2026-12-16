import {chromium} from 'playwright';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const root='live-media';await mkdir(root,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
async function capture(lang,id,title){
 const dir=root+'/'+lang;await mkdir(dir,{recursive:true});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,locale:lang,permissions:['camera','microphone']});
 const p=await context.newPage();
 await p.addInitScript(({lang})=>{
   localStorage.setItem('anyminus:language',lang);
   localStorage.setItem('anyminus:bright-player-background','false');
   const NativeRecorder=window.MediaRecorder;
   window.MediaRecorder=class extends NativeRecorder{
    constructor(stream,...args){super(stream,...args);if(stream.getVideoTracks().length)window.__appRecordingStream=stream}
   };
   const original=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(destination,...args){
    const value=original.call(this,destination,...args);
    if(destination instanceof AudioDestinationNode){
     window.__taps??=[];
     let tap=window.__taps.find(t=>t.ctx===this.context);
     if(!tap){tap={ctx:this.context,dest:this.context.createMediaStreamDestination()};window.__taps.push(tap)}
     original.call(this,tap.dest);
    }
    return value;
   };
 },{lang});
 await p.addInitScript({content:await readFile('scripts/performer.js','utf8')+'\nwindow.anyminusPerformer.installCamera();'});
 const b=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 await p.goto('https://anyminus.github.io/app/#/track/'+id,{waitUntil:'domcontentloaded'});
 await p.waitForTimeout(5000);
 console.log('TRACK',lang,id,(await p.locator('body').innerText()).slice(0,2000));
 await p.screenshot({path:dir+'/track.jpg',type:'jpeg',quality:94});
 const play=b(lang==='ru'?'Воспроизвести':'Play');
 if(await play.isVisible())await play.click();
 await b(lang==='ru'?'Пауза':'Pause').waitFor({timeout:45000});
 // Capture only actual media output and actual browser pixels. No music, lyric or catalog interception.
 async function clip(name,seconds=12){
  const frames=dir+'/'+name+'-frames';await mkdir(frames,{recursive:true});
  await p.evaluate(()=>{
   if(!window.__taps?.length)throw Error('No actual audio graph observed');
   let stream;
   if(window.__resultStream){stream=window.__resultStream;}else if(window.__appRecordingStream){
    stream=new MediaStream(window.__appRecordingStream.getAudioTracks());
   }else{
    const mix=new AudioContext(),dest=mix.createMediaStreamDestination();
    for(const tap of window.__taps)mix.createMediaStreamSource(tap.dest.stream).connect(dest);
    mix.resume();window.__recordMix=mix;stream=dest.stream;
   }
   window.__audioChunks=[];window.__rec=new MediaRecorder(stream,{mimeType:'audio/webm;codecs=opus'});
   window.__rec.ondataavailable=e=>window.__audioChunks.push(e.data);
   window.__rec.start();
  });
  const began=Date.now();
  for(let i=0;i<seconds*20;i++){
   await p.screenshot({path:frames+'/'+String(i).padStart(5,'0')+'.jpg',type:'jpeg',quality:91});
   const wait=began+(i+1)*50-Date.now();if(wait>0)await p.waitForTimeout(wait);
  }
  const elapsed=(Date.now()-began)/1000;
  const audio=await p.evaluate(async()=>{
   await new Promise(resolve=>{window.__rec.onstop=resolve;window.__rec.stop()});
   const bytes=[...new Uint8Array(await new Blob(window.__audioChunks).arrayBuffer())];await window.__recordMix?.close();window.__recordMix=null;return bytes;
  });
  await writeFile(dir+'/'+name+'.webm',Buffer.from(audio));
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(seconds*20/elapsed),'-i',frames+'/%05d.jpg','-i',dir+'/'+name+'.webm','-vf','fps=30,scale=390:844','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',dir+'/'+name+'.mp4']);
  const data=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',dir+'/'+name+'.mp4']));
  if(!data.streams.some(x=>x.codec_type==='audio')||Number(data.format.duration)<6)throw Error('Media verification failed');
  execFileSync('ffmpeg',['-hide_banner','-i',dir+'/'+name+'.mp4','-af','volumedetect','-vn','-sn','-f','null','-'],{stdio:['ignore','pipe','pipe']});
  await p.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:94});
  console.log('CAPTURED',lang,name,Number(data.format.duration),data.streams.map(s=>s.codec_type+':'+s.codec_name).join(','));
 }
 if(lang==='en'){
  const chorus=p.locator('.lyric').filter({hasText:/jingle bell.*jingle bell/i}).first();
  if(await chorus.count())await chorus.click();
  await p.waitForTimeout(500);
 }
 await clip('player');
 const rec=b(/^(?:Записать видео|Record video)/);
 if(await rec.isVisible())await rec.click();
 const no=b(lang==='ru'?'Нет':'No');if(await no.isVisible())await no.click();
 await p.getByLabel(lang==='ru'?'Предпросмотр камеры':'Camera preview').waitFor({timeout:20000});
 const settings=b(lang==='ru'?'Настройки звука':'Sound settings');
 if(await settings.isVisible()){await settings.click();await p.screenshot({path:dir+'/effects.jpg',type:'jpeg',quality:94});await b(lang==='ru'?'Закрыть настройки звука':'Close sound settings').click()}
 await b(lang==='ru'?'Начать запись':'Start recording').click();
 await p.getByRole('timer').filter({hasText:/REC/}).waitFor({timeout:25000});
 await clip('camera');
 await b(lang==='ru'?'Остановить':'Stop').click();
 await p.getByRole('heading',{name:lang==='ru'?'Видео готово!':'Video ready!',exact:true}).waitFor({timeout:30000});
 await p.screenshot({path:dir+'/share.jpg',type:'jpeg',quality:94});


 if(lang==='en'){
  await p.locator('video').filter({visible:true}).last().evaluate(async v=>{await v.play();window.__resultStream=v.captureStream()});
  await clip('share',8);
 }
 await writeFile(dir+'/receipt.json',JSON.stringify({lang,track:id,title,captureUrl:'https://anyminus.github.io/app/',cameraSource:'prerecorded_original_animated_footage',physicalDeviceVerified:false,recordedAt:new Date().toISOString()},null,2));
 await context.close();
}
try{
 if(process.env.EN_TRACK)await capture('en',process.env.EN_TRACK,'Jingle Bell Rock — Bobby Helms');
 else await capture('ru','108591168','Матушка')
}finally{await browser.close()}
