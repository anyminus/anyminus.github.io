// Only allowlisted route kinds and numeric public song/artist IDs leave this module.
const routes=Object.freeze(/** @type {const} */ ({
 home:'home_open',live:'home_open',search:'search_open',track:'song_open',artist:'artist_open',
 collection:'collection_open',playlist:'playlist_open',playlists:'playlist_open',
 'public-playlist':'playlist_open','shared-playlist':'playlist_open',
 settings:'settings_open',profile:'profile_open',favorites:'favorites_open',history:'recordings_open'
}));
/** @param {{page:string,id:string,author_id?:string}} route */
export function journeyRoute(route){
 if(!Object.hasOwn(routes,route.page))return null;
 const kind=routes[/** @type {keyof typeof routes} */(route.page)];
 const id=route.page==='artist'?route.author_id:route.page==='track'?route.id:null;
 return {kind,trackId:typeof id==='string'&&/^\d{1,20}$/.test(id)?id:null};
}
