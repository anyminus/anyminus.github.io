export function storyVideoPlan(duration,width){
 if(!Number.isFinite(duration)||duration<=0||duration>900||!Number.isFinite(width)||width<=0)throw Error('Unsupported story duration or geometry');
 const audioBitrate=duration>600?96000:duration>360?128000:256000,videoBitrate=Math.min(2200000,Math.floor(28_000_000*8*.90/duration)-audioBitrate);

 const maxWidth=videoBitrate<240000?240:videoBitrate<650000?360:videoBitrate<1100000?540:720;
 return {width:Math.max(2,Math.floor(Math.min(width,maxWidth)/2)*2),videoBitrate,audioBitrate};
}

// Reserve headroom below the recorder's 180 MiB emergency stop.
export function androidCaptureRate(requested,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return requested;
 return Math.min(requested,Math.max(500000,Math.floor(150*1024*1024*8/seconds)-256000));
}
