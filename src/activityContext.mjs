/** Only structured IDs may be used. Never submit playlist names, URLs or signed snapshots. */
/** @param {unknown} value */
export function listId(value){
 if(typeof value!=='string')return null;
 const id=value.replace(/^(public-|external-)/,'');
 return /^(?:[0-9]{1,20}|ym-[1-9]\d{0,19}-[1-9]\d{0,19}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i.test(id)?id:null;
}
/** @param {{page:string,id:string,author_id?:string}} route @param {unknown} [searchId] */
export function songOrigin(route,searchId){
 const {page,id,author_id}=route;
 if(page==='search')return typeof searchId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(searchId)?'search:'+searchId:'search';
 if(['playlist','collection','public-playlist'].includes(page)){
  const key=listId(id);return key?page+':'+key:page;
 }
 if(page==='artist'||page==='track'){
  const key=page==='artist'?author_id:id;
  return key&&/^\d{1,20}$/.test(key)?page+':'+key:page;
 }
 return ['home','live','favorites','history','profile','shared-playlist','playlists','karaoke-ready','settings','mini-player','proposal-history','ready-notice'].includes(page)?page:'unknown';
}
/** @param {unknown} value */
export function checkedOrigin(value){
 if(typeof value!=='string'||value.length>85)return 'unknown';
 const [page,id,...extra]=value.split(':');
 if(extra.length)return 'unknown';
 if(id===undefined)return ['entry','unknown','mini-player','ready-notice','proposal-history','home','live','artist','favorites','history','search','profile','playlist','collection','public-playlist','shared-playlist','playlists','karaoke-ready','track','settings'].includes(page)?page:'unknown';
 return songOrigin({page,id,author_id:id},page==='search'?id:undefined)===value?value:'unknown';
}
/** @param {{id:string,query:string,token:string}|null} receipt @param {unknown} query @param {unknown} token */
export function searchIdForSession(receipt,query,token){
 return receipt&&typeof token==='string'&&token!==''&&receipt.token===token&&receipt.query===query&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(receipt.id)?receipt.id:null;
}
