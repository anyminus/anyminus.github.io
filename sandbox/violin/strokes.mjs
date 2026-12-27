// Bow position in mm, indexed by the same note lookup as the audio clock.
// Integrate each stroke once, so a seek and a normal play give the same pose.
export function planStrokes(notes,speed=.3,tempo=1){
  const limit=142, initial=-82;
  let x=initial, direction=1;
  const segments=notes.map(({start,duration})=>{
    const distance=Math.min(2*limit,duration*1000*speed/tempo);
    if(Math.abs(x+direction*distance)>limit&&direction*x>0)direction*=-1;
    const from=x;
    x=Math.max(-limit,Math.min(limit,x+direction*distance));
    direction*=-1;
    return {from,span:x-from,start,duration};
  });
  return (i,time)=>{
    const line=segments[i];
    if(!line)return initial;
    const p=Math.min(1,Math.max(0,(time-line.start)/line.duration));
    // Accelerate at the start and decelerate before reversing direction.
    const edge=.14;
    const travel=p<edge?p*p/(2*edge):p>1-edge?1-edge-(1-p)**2/(2*edge):p-edge*.5;
    return line.from+line.span*travel/(1-edge);
  };
}
