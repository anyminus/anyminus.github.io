import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewIndex,reviewQueue,reviewDetail,reviewDecision} from '../src/lyrics-review.mjs';
import {parseRoute} from '../src/model.mjs';
const id='c62c26d6-8287-4a43-9954-92f42ac098c8';
const pilot='pilot-149116008';
const version=2;
const rows=[{startMs:150,text:'First'},{startMs:1380,text:'Second'}];
const example={id,draft:rows,existing:[],version,canPublish:true,canRework:true,durationMs:4000};
test('route opens a separate private screen',()=>assert.deepEqual(parseRoute('#/lyrics-review'), {page:'lyrics-review',id:''}));
test('lyrics highlight exact starts and never depends on ends',()=>{
 assert.deepEqual([0,149,150,1379,1380].map(ms=>reviewIndex(rows,ms)),[-1,-1,0,0,1]);
 assert.throws(()=>reviewDetail({...example,draft:[rows[0],rows[0]]},id));
 assert.throws(()=>reviewDetail({...example,draft:[{startMs:4000,text:'invalid'}]},id));
});
test('pilot clips are never publishable',()=>{
 const d=reviewDetail({...example,id:pilot,canRework:false,canPublish:false},pilot);
 assert.throws(()=>reviewDecision(d,'publish'));
 assert.throws(()=>reviewDetail({...example,id:pilot},pilot));
});
test('decision is tied to revision and exact version; rework has a reason',()=>{
 const d=reviewDetail(example,id);
 assert.deepEqual(reviewDecision(d,'publish'),{id,version,action:'publish'});
 assert.throws(()=>reviewDecision(d,'rework','  '));
 assert.deepEqual(reviewDecision(d,'rework',' bad first line '),{id,version,action:'rework',reason:'bad first line'});
 assert.throws(()=>reviewDecision({...d,canPublish:false},'publish'));
});
test('queue rejects invalid or duplicate rows',()=>{
 const draft={id,trackId:'1234',title:'Title',artist:'Singer',phase:'ready',favorite:true};
 assert.equal(reviewQueue({next:null,items:[draft]}).items[0].id,id);
 assert.throws(()=>reviewQueue({next:null,items:[draft,draft]}));
 assert.throws(()=>reviewQueue({next:null,items:[{...draft,phase:'pilot'}]}));
});

test('both review queues and vocal preview take playback from the original',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=path=>readFileSync(new URL('../src/'+path+'.tsx',import.meta.url),'utf8');
 assert.match(source('interface-templates/default/AppView'),/<LazyLyricsReview [^>]*onKaraokeStart=\{original.close\}/);
 const review=source('LyricsReview');
 assert.equal(review.match(/<FullLyricsReviewPlayer [^>]*onKaraokeStart=\{onKaraokeStart\}/g)?.length,2);
 assert.match(source('FullLyricsReviewPlayer'),/<LiveCatalog [^>]*onKaraokeStart=\{onKaraokeStart\}/);
 assert.match(source('interface-templates/default/LyricsReviewView'),/<audio [^>]*onPlay=\{onKaraokeStart\}/);
});

test('track preparation takes priority over creation without a local order or admin list',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../src/interface-templates/default/components/components.tsx',import.meta.url),'utf8');
 const row=source.slice(source.indexOf('export function TrackRow('));
 assert.match(row,/preparation\?<span[^>]*>\{trUi\(preparation\)\}/);
 assert.ok(row.indexOf('preparation?')<row.indexOf('onClick={onCreateKaraoke}'));
 const {preparationLabel:label}=await import('../src/lyrics-review.mjs');
 for(const [reason,expected] of [['lyrics_quality_review','Ожидает проверки'],['lyrics_quality_blocked','Создание недоступно'],['lyrics_generation_pending','Синхронизация текста']]){
  assert.equal(label({ready:false,karaokeUnavailableReason:reason,externalLyricsEligible:true},false),expected);
 }
 assert.equal(label({ready:true},true),null);
 assert.equal(label({ready:false},true),'Ожидает проверки');
 assert.equal(label({ready:false},false),null);
});
