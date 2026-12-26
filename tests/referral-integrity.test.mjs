import test from 'node:test';
import assert from 'node:assert/strict';
import {selectMiniEnvelope,invitationCandidate,isTrackedShareLaunch,normalizePreparedShare,parseTrackedShareStart,trackedShareUrl} from '../src/shareReferral.mjs';
import {encodeCollectionShare,encodeSharePlaylist} from '../src/share-navigation.mjs';
import {invitationShareUrl,browserReferralToken} from '../src/miniAppLinks.mjs';

test('no unsigned fallback during preparation or failure',()=>{
 for(const surface of ['checking','mini','browser']){
  assert.equal(invitationCandidate(surface,true,null,'123',null),null);
  assert.equal(!!invitationCandidate(surface,false,null,'123',null),surface==='browser');
 }
});
test('registered alias syntax includes underscores and excludes navigation prefixes',()=>{
 assert.ok(isTrackedShareLaunch('zo_insta'));
 for(const value of ['track_123','sh1_bad','am1_campaign','artist_1'])assert.equal(isTrackedShareLaunch(value),false);
});
test('validated invitations preserve sender code and destination',()=>{
 const collection=encodeCollectionShare('external','ym-123-45'),playlist=encodeSharePlaylist(['123','456']);
 assert.ok(collection&&playlist);
 for(const code of ['fa8c0000000000000000ffffffffffff','fa8c0000000000000000fbefbefbefbe','1234567890124234ab12345678901234']){
  for(const [id,navigation] of [[null,null],['123',null],[null,collection],[null,playlist]]){
   const url=trackedShareUrl(code,id,navigation);
   const item=normalizePreparedShare({url,code},id,Date.now(),navigation);
   assert.ok(item);
   assert.equal(normalizePreparedShare({url:url+'x',code},id,Date.now(),navigation),null);
   const token=new URL(url).searchParams.get('startapp');
   assert.equal(parseTrackedShareStart(token).code,code);
   for(const surface of ['mini','browser']){
    const candidate=invitationCandidate(surface,true,item.url,id,navigation);
    const link=invitationShareUrl(candidate,surface,'https://go.anyminus.ru/',{});
    assert.equal(surface==='mini'?new URL(link).searchParams.get('startapp'):browserReferralToken(link),token);
   }
  }
 }
});

test('campaign launch survives stale SDK without mixing identities or signatures',()=>{
 const sdk='user=%7B%22id%22%3A1%7D&auth_date=1798258495&hash=old';
 const fresh=sdk.replace('495','496').replace('old','new')+'&start_param=ka';
 assert.equal(selectMiniEnvelope(fresh,sdk),fresh);
 for(const code of ['X','NON_REGISTERED_123','x'.repeat(512),'bad!','x'.repeat(513)]){
  const next=fresh.replace('=ka','='+code);
  assert.equal(selectMiniEnvelope(next,sdk),code.includes('!')||code.length>512?sdk:next);
 }
 for(const bad of [fresh.replace('496','494'),fresh.replace('%3A1','%3A2'),fresh+'&start_param=other',fresh.replace('hash=','missing=')])assert.equal(selectMiniEnvelope(bad,sdk),sdk);
 assert.equal(selectMiniEnvelope(fresh,sdk+'&start_param=zo_insta'),sdk+'&start_param=zo_insta');
 assert.ok(isTrackedShareLaunch('am1_campaign_telegram_ka'));
 assert.ok(isTrackedShareLaunch('ka'));
 assert.equal(isTrackedShareLaunch('am1_campaign_telegram_home'),false);
});
