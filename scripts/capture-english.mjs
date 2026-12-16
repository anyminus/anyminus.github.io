import {chromium} from 'playwright';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root='live-media';await mkdir(root,{recursive:true});
// Reuse the already approved photorealistic camera demo, not the illustrated performer.
// Crop only the face region of the previous public camera example. No claim of live or synchronized human singing.
execFileSync('ffmpeg',['-y','-loglevel','error','-i','lessons/media/07.mp4','-t','5','-an','-vf','crop=170:230:95:150,scale=360:488,fps=30,format=yuv420p','-f','yuv4mpegpipe','live-media/performer.y4m']);
// Chromium's default fake microphone emits a periodic test pulse. Supply
// a looping PCM silence file instead; the actual karaoke music is recorded by the app.
execFileSync('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t','60','-c:a','pcm_s16le','live-media/silent-mic.wav']);
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+resolve('live-media/performer.y4m'),'--use-file-for-fake-audio-capture='+resolve('live-media/silent-mic.wav')]});
async function findTrack(){
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'en'});
 const p=await context.newPage();
 await p.addInitScript(()=>localStorage.setItem('anyminus:language','en'));
 try{
  await p.goto('https://anyminus.github.io/app/',{waitUntil:'domcontentloaded'});
  await p.getByRole('button',{name:'Search',exact:true}).click();
  const response=p.waitForResponse(r=>r.ok()&&new URL(r.url()).pathname==='/demo/search'&&new URL(r.url()).searchParams.get('q')==='Jingle Bell Rock',{timeout:45000});
  await p.locator('input').filter({visible:true}).first().fill('Jingle Bell Rock');
  const res=await response, origin=new URL(res.url()).origin, payload=await res.json();
  const lookup=async(path,query)=>p.evaluate(async ({origin,path,query})=>{const u=new URL(path,origin);for(const [k,v] of Object.entries(query))u.searchParams.set(k,v);const r=await fetch(u);return {http:r.status,data:r.ok?await r.json():null}},{origin,path,query});
  const all=new Map(payload.items.map(t=>[t.providerTrackId,t]));
  for(const q of ['Bobby Helms Jingle Bell Rock','Jingle Bells']){
   await p.waitForTimeout(3200);
   const more=await lookup('/demo/search',{q,limit:'15'});
   console.log('SEARCH',q,more.http);
   for(const t of more.data?.items??[])all.set(t.providerTrackId,t);
  }
  const items=[...all.values()].filter(t=>/^jingle bells?( rock)?$/i.test(t.title)&&/^\d+$/.test(t.providerTrackId));
  const ready=[];
  for(const t of items){
   const bobby=/^Bobby Helms$/i.test(t.artist), reported=t.karaokeStatus?.state==='ready';
   if(!bobby&&!reported)continue;
   const cat=await lookup('/demo/catalog',{providerTrackId:t.providerTrackId});
   const row=cat.data?.items?.find(x=>x.providerTrackId===t.providerTrackId);
   console.log('CANDIDATE',JSON.stringify({id:t.providerTrackId,title:t.title,artist:t.artist,searchState:t.karaokeStatus?.state,searchLyrics:t.karaokeStatus?.lyricsFormat,catalogHttp:cat.http,catalogReady:!!row?.pairOperationId,catalogLyrics:row?.lyricsFormat,catalogAvailable:row?.karaokeAvailable}));
   if(bobby&&row?.pairOperationId&&row.karaokeAvailable!==false&&row.lyricsFormat!=='NONE'&&row.lyricsFormat!=='TEXT')ready.push(t);
  }
  const exact=ready.filter(t=>/^jingle bell rock$/i.test(t.title));
  const candidates=exact.length?exact:ready;
  assert.equal(candidates.length,1,'Expected one ready matching recording with timed lyrics; no substitute track');
  console.log('READY TRACK',candidates[0].providerTrackId,candidates[0].title,candidates[0].artist);
  return candidates[0];
 }finally{await context.close()}
}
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

 const b=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 await p.goto('https://anyminus.github.io/app/#/track/'+id,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.body.innerText.includes('Bobby Helms'),{},{timeout:45000});
 await p.screenshot({path:dir+'/track.jpg',type:'jpeg',quality:94});
 const play=b('Play'),pause=b('Pause');
 try{
  await play.or(pause).first().waitFor({timeout:60000});
  if(await play.isVisible())await play.click();
  await pause.waitFor({timeout:45000});
 }catch(e){console.log('PLAYER STATE', (await p.locator('body').innerText()).slice(0,1500),await p.locator('button').evaluateAll(es=>es.map(e=>({label:e.getAttribute('aria-label'),text:e.innerText,disabled:e.disabled})).slice(0,40)));await p.screenshot({path:dir+'/player-error.jpg'});throw e}

 const timeline=p.locator('.karaoke-timeline input');
 const chorus=p.locator('button.lyric').filter({hasText:/jingle bell.*jingle bell/i}).first();
 await chorus.waitFor({state:'attached',timeout:45000});
 async function seekChorus(){
  await chorus.click({force:true});
  await p.waitForFunction(()=>document.querySelector('button.lyric[data-active="true"]')?.textContent?.toLowerCase().includes('jingle bell'),{},{timeout:10000});
  return Number(await timeline.inputValue());
 }
 let chorusStart=await seekChorus();assert.ok(Number.isFinite(chorusStart)&&chorusStart>=0);
 // Capture actual media output and browser pixels. No music, lyric or catalog interception.
 async function clip(name,seconds=12){
  const frames=dir+'/'+name+'-frames';await mkdir(frames,{recursive:true});
  await p.evaluate(()=>{
   if(!window.__resultStream&&!window.__taps?.length&&!window.__appRecordingStream)throw Error('No actual audio graph observed');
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
  execFileSync('ffmpeg',['-y','-loglevel','error','-ss','0.3','-i',dir+'/'+name+'.mp4','-frames:v','1','-q:v','2',dir+'/'+name+'.jpg']);
  console.log('CAPTURED',lang,name,Number(data.format.duration),data.streams.map(s=>s.codec_type+':'+s.codec_name).join(','));
 }
 // The published player passed the click audit. Preserve its exact bytes and poster.
 const previous=JSON.parse(await readFile('assets/media/live/en/receipt.json','utf8'));
 assert.equal(previous.track,id);
 for(const ext of ['mp4','jpg'])await writeFile(dir+'/player.'+ext,await readFile('assets/media/live/en/player.'+ext));
 assert.equal(createHash('sha256').update(await readFile(dir+'/player.mp4')).digest('hex'),previous.hashes.player);
 await seekChorus();
 const rec=b(/^(?:Записать видео|Record video)/);
 await rec.waitFor({timeout:20000});await rec.click();
 const no=b(lang==='ru'?'Нет':'No');if(await no.isVisible())await no.click();
 await p.getByLabel(lang==='ru'?'Предпросмотр камеры':'Camera preview').waitFor({timeout:20000});
 const settings=b('Sound settings');
 await settings.waitFor({timeout:25000});await settings.click();await p.screenshot({path:dir+'/effects.jpg',type:'jpeg',quality:94});await b('Close sound settings').click();
 const startRecord=b('Start recording');
 await startRecord.waitFor({timeout:25000});
 await p.waitForFunction(()=>{const e=document.querySelector('.karaoke-timeline input');return e&&!e.disabled},{},{timeout:15000});
 // The lyric buttons are hidden behind the camera canvas. The range input is
 // the same real seek control, enabled only when camera transport is ready.
 await timeline.fill(String(Math.round(chorusStart*10)/10));
 await p.waitForFunction(at=>Math.abs(Number(document.querySelector('.karaoke-timeline input')?.value)-at)<.4,chorusStart,{timeout:10000});
 console.log('CAMERA SEEK',Number(await timeline.inputValue()),'expected',chorusStart);
 await startRecord.click();
 await p.getByRole('timer').filter({hasText:/REC/}).waitFor({timeout:25000});
 const cameraAt=Number(await timeline.inputValue());
 assert.ok(Number.isFinite(cameraAt)&&Math.abs(cameraAt-chorusStart)<5,'Recording did not begin near chorus');
 await clip('camera');
 await b(lang==='ru'?'Остановить':'Stop').click();
 await p.getByRole('heading',{name:lang==='ru'?'Видео готово!':'Video ready!',exact:true}).waitFor({timeout:30000});
 await p.screenshot({path:dir+'/share.jpg',type:'jpeg',quality:94});


 if(lang==='en'){
  const result=p.getByLabel('Recorded video',{exact:true}).or(p.locator('.recording-result-screen video')).first();
  await result.waitFor({timeout:15000});
  // Export the exact local recording, without a second MediaRecorder or a
  // second captureStream. The preview pixels and audio come from that file.
  const source=await result.evaluate(async v=>{
   if(v.readyState<2)await new Promise((ok,fail)=>{v.addEventListener('loadeddata',ok,{once:true});v.addEventListener('error',fail,{once:true})});
   const url=v.currentSrc||v.src;
   if(!url.startsWith('blob:'))throw Error('Expected local app recording');
   const r=await fetch(url);if(!r.ok)throw Error('Cannot read local recording');
   return Array.from(new Uint8Array(await r.arrayBuffer()));
  });
  const raw=dir+'/recording-source.bin';
  await writeFile(raw,Buffer.from(source));
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',raw]));
  assert.ok(probe.streams.some(x=>x.codec_type==='audio')&&probe.streams.some(x=>x.codec_type==='video'),'App result needs audio and video');
  const duration=Number(probe.format.duration);
  const seconds=Math.min(8,Number.isFinite(duration)?duration-.3:8);
  assert.ok(seconds>=6,'App recording is too short');
  const frames=dir+'/share-frames';await mkdir(frames,{recursive:true});
  await result.evaluate(async v=>{v.pause();v.currentTime=0;if(v.seeking)await new Promise(ok=>v.addEventListener('seeked',ok,{once:true}));});
  // Seek exact frame times in the real result view; no live recording clock drift.
  const fps=15, count=Math.floor(seconds*fps);
  for(let i=0;i<count;i++){
   await result.evaluate(async(v,t)=>{if(Math.abs(v.currentTime-t)<.001)return;await new Promise((ok,fail)=>{v.addEventListener('seeked',ok,{once:true});v.addEventListener('error',fail,{once:true});v.currentTime=t})},i/fps);
   await p.screenshot({path:frames+'/'+String(i).padStart(5,'0')+'.jpg',type:'jpeg',quality:91});
  }
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(fps),'-i',frames+'/%05d.jpg','-i',raw,'-map','0:v:0','-map','1:a:0','-t',String(count/fps),'-vf','fps=30,scale=390:844','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',dir+'/share.mp4']);
  execFileSync('ffmpeg',['-y','-loglevel','error','-ss','0.3','-i',dir+'/share.mp4','-frames:v','1','-q:v','2',dir+'/share.jpg']);
  console.log('CAPTURED en share',count/fps,'direct app recording audio');
 }
 const hashes={};for(const name of ['player','camera','share'])hashes[name]=createHash('sha256').update(await readFile(dir+'/'+name+'.mp4')).digest('hex');
 await writeFile(dir+'/receipt.json',JSON.stringify({lang,track:id,title,chorusStartSeconds:chorusStart,cameraStartSeconds:cameraAt,captureUrl:'https://anyminus.github.io/app/',cameraSource:'previously_approved_photorealistic_demo_crop',physicalDeviceVerified:false,lipSyncVerified:false,shareAudioSource:'actual_local_recording_file',microphoneSource:'silent_pcm_wav',hashes,recordedAt:new Date().toISOString()},null,2));
 await context.close();
}
try{
 const track=await findTrack();await capture('en',track.providerTrackId,track.title+' — '+track.artist)
}finally{await browser.close()}
