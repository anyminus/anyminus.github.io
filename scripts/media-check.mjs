import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
for(const name of ['player','camera']){
 const file=name==='camera'?'lessons/media/07.mp4':'assets/media/live/ru/player.mp4';
 const probe=spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file],{encoding:'utf8'});assert.equal(probe.status,0,probe.stderr);
 const info=JSON.parse(probe.stdout);assert.ok(info.streams.some(s=>s.codec_type==='audio'&&s.codec_name==='aac'));assert.ok(Number(info.format.duration)>10);
 const vol=spawnSync('ffmpeg',['-hide_banner','-i',file,'-af','volumedetect','-vn','-sn','-f','null','-'],{encoding:'utf8'});assert.equal(vol.status,0,vol.stderr);
 const mean=Number(vol.stderr.match(/mean_volume: ([-.\d]+)/)?.[1]);assert.ok(Number.isFinite(mean)&&mean>-55,name+' is silent');
 const hashes=spawnSync('ffmpeg',['-v','error','-i',file,'-vf','fps=1','-an','-f','framemd5','-'],{encoding:'utf8'});assert.equal(hashes.status,0,hashes.stderr);
 assert.ok(new Set(hashes.stdout.split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split(',').at(-1).trim())).size>4,name+' does not move');
 console.log('MEDIA PASS',name,info.format.duration,'seconds',mean,'dBFS, motion and AAC verified');
}
