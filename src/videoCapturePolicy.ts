export const VIDEO_CAPTURE_RATIO=9/16;
// Rotate the same encoder budget without stretching the camera.
export function portraitCaptureSize(profile:{width:number;height:number}){
 const units=Math.max(2,Math.floor(Math.min(profile.width/16,profile.height/9)/2)*2);
 return {width:9*units,height:16*units};
}

export function captureSize(profile:{width:number;height:number},wide:boolean){
 const size=portraitCaptureSize(profile);
 return wide?{width:size.height,height:size.width}:size;
}

/** Stable toolbar position for the upper teleprompter. All dimensions are CSS pixels. */
export function topLyricsToolsY(width:number,anchor:number,normalTop:number,dockTop:number,toolsHeight:number){
 const start=Math.max(anchor,normalTop);
 const available=Math.max(0,dockTop-start-toolsHeight-8);
 return start+Math.min(width*.62,available);
}
const lyricsPositionKey='anyminus:video-lyrics-at-top-v1';
export function readLyricsAtTop(){try{return localStorage.getItem(lyricsPositionKey)!=='false'}catch{return true}}
export function saveLyricsAtTop(value:boolean){try{localStorage.setItem(lyricsPositionKey,String(value))}catch{}}
