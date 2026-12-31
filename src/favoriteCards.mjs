// A display-only snapshot of explicit favorites on this device. No readiness,
// playback grant, session token, history, or lyrics is stored in this cache.
const idPattern=/^\d{1,20}$/;
const scopePattern=/^(guest|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const maxCards=1000;
const maxText=512;
const hosts=new Set(['avatars.yandex.net','avatars.mds.yandex.net','avatars-fast.yandex.net']);

/** @typedef {{providerTrackId:string,title:string,artist:string,coverUrl:string|null}} FavoriteCard */
/** @param {unknown} scope */
export function favoriteCardsKey(scope){return typeof scope==='string'&&scopePattern.test(scope)?`anyminus:favorite-cards:v2:${scope.toLowerCase()}`:null;}
/** @param {unknown} value @param {string} id */
export function hasFavoriteCard(value,id){
 return !!value&&typeof value==='object'&&value.providerTrackId===id&&!value.metadataUnavailable&&typeof value.title==='string'&&!!value.title.trim()&&typeof value.artist==='string'&&!!value.artist.trim();
}
function cover(value,id){
 if(typeof value!=='string'||value.length>1024)return null;
 if(value===`/demo/artwork/${id}`)return value;
 try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&hosts.has(u.hostname)&&u.pathname.startsWith('/get-music-content/'))return u.href}catch{}
 return null; // use the existing canonical artwork proxy for this ID
}
/** @param {unknown} value @param {string} id @returns {FavoriteCard|null} */
function compact(value,id){
 if(!idPattern.test(id)||!hasFavoriteCard(value,id)||value.title.length>maxText||value.artist.length>maxText)return null;
 return {providerTrackId:id,title:value.title,artist:value.artist,coverUrl:cover(value.coverUrl,id)};
}
/** @param {Pick<Storage,'getItem'>} storage @param {unknown} scope @returns {Record<string,FavoriteCard>} */
export function readFavoriteCards(storage,scope){
 const key=favoriteCardsKey(scope);if(!key)return {};
 try{
  const raw=storage.getItem(key);if(!raw||raw.length>2_000_000)return {};
  const parsed=JSON.parse(raw);if(!Array.isArray(parsed))return {};
  const cards={};for(const item of parsed.slice(0,maxCards))if(item&&typeof item.providerTrackId==='string'){const value=compact(item,item.providerTrackId);if(value)cards[value.providerTrackId]=value;}
  return cards;
 }catch{return {}}
}
/** @param {string[]} ids @param {Record<string,unknown>} current @param {Record<string,FavoriteCard>} prior @returns {Record<string,FavoriteCard>} */
export function selectFavoriteCards(ids,current,prior){
 const selected={};if(!Array.isArray(ids))return selected;
 for(const id of [...new Set(ids)].slice(0,maxCards)){if(typeof id!=='string'||!idPattern.test(id))continue;const value=compact(current[id],id)??compact(prior[id],id);if(value)selected[id]=value;}
 return selected;
}
/** @param {Pick<Storage,'getItem'|'setItem'|'removeItem'>} storage @param {unknown} scope @param {string[]} ids @param {Record<string,FavoriteCard>} cards */
export function persistFavoriteCards(storage,scope,ids,cards){
 const key=favoriteCardsKey(scope);if(!key||!Array.isArray(ids))return false;
 const rows=[...new Set(ids)].slice(0,maxCards).flatMap(id=>{const value=typeof id==='string'?compact(cards[id],id):null;return value?[value]:[]});
 try{if(!rows.length){if(storage.getItem(key)!==null)storage.removeItem(key);return true;}const value=JSON.stringify(rows);if(storage.getItem(key)!==value)storage.setItem(key,value);return true;}catch{return false;}
}
