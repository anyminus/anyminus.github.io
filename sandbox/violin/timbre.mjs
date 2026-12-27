// Estimate partial magnitudes in overlapping windows so that vibrato and
// changes of bow direction do not cancel out during spectral analysis.
export function partials(x,rate,hz,count){
  const n=Math.min(x.length,Math.round(.046*rate)), out=new Float64Array(count);
  const frames=Math.max(1,Math.min(16,Math.floor(x.length/n)));
  for(let k=1;k<=count;k++){
    const w=2*Math.PI*k*hz/rate;
    if(w>Math.PI*.9)break;
    const c=2*Math.cos(w);
    for(let j=0;j<frames;j++){
      const offset=Math.floor((x.length-n)*(j+.5)/frames);
      let a=0,b=0;
      for(let i=0;i<n;i++){
        const s=x[offset+i]+c*a-b;
        b=a;a=s;
      }
      out[k-1]+=Math.max(0,a*a+b*b-c*a*b);
    }
    out[k-1]=Math.sqrt(out[k-1]);
  }
  const norm=Math.hypot(...out)||1;
  return Array.from(out,v=>v/norm);
}

// Retain the recorded attack, vibrato and the non-harmonic component.
// Only adjust strong mismatches; cap gain on weak or absent partials.
export function contours(source,target,hz){
  const norm=Math.hypot(...target)||1;
  const bands=target.slice(0,12).map((v,i)=>{
    const a=source[i]||0,b=v/norm;
    const db=20*Math.log10((b+.055)/(a+.055));
    return {hz:hz*(i+1),q:Math.max(5,(i+1)*1.48),
      gain:Math.max(-6,Math.min(7,.7*db)),weight:Math.abs(a-b)};
  });
  return bands.filter(b=>b.weight>.052&&Math.abs(b.gain)>.85)
    .sort((a,b)=>b.weight-a.weight).slice(0,6);
}
