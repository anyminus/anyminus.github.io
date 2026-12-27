// Stereo image from unequal arrival times and levels, never polarity-inverted
// copies of the direct signal. Tail energy is independent of sample rate.
export function roomResponse(ctx, part) {
  const rate = ctx.sampleRate, piano = part === 'piano';
  const impulse = ctx.createBuffer(2, Math.ceil(rate * 2.25), rate);
  let seed = piano ? 24031 : 52807;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2147483648) - 1;
  for (let c = 0; c < 2; c++) {
    const x = impulse.getChannelData(c);
    const near = piano ? c === 1 : c === 0;
    const taps = near ? [[9,.39],[18,.29],[29,-.23],[44,.19],[68,.13]]
                      : [[13,.31],[22,-.32],[35,.26],[51,.21],[74,-.16]];
    for (const [ms, level] of taps)
      x[Math.round(rate * (ms + (piano ? 7 : 0)) / 1000)] = level;
    let low = 0, bass = 0, power = 0;
    const cutoff = 1 - Math.exp(-2*Math.PI*3800/rate);
    const rolloff = 1 - Math.exp(-2*Math.PI*150/rate);
    const start = Math.ceil(rate * .039);
    const tail = new Float32Array(x.length-start);
    for(let i=0;i<tail.length;i++){
      const t=i/rate, n=random();
      low += cutoff*(n-low);
      bass += rolloff*(low-bass);
      const y = Math.min(1,t/.028)*((low-bass)*Math.exp(-3.3*t) + .57*(n-low)*Math.exp(-6.9*t));
      tail[i]=y;power+=y*y;
    }
    const scale=(piano ? .54 : .64)/Math.sqrt(power);
    for(let i=0;i<tail.length;i++)x[start+i]+=scale*tail[i];
  }
  return impulse;
}

// Short diffuse arrivals for a stereo pair. Each all-pass stage changes
// timing without imposing a fixed comb on the source magnitude spectrum.
export function stereoPair(ctx){
  const rate=ctx.sampleRate, ir=ctx.createBuffer(2,Math.ceil(rate*.082),rate);
  for(let c=0;c<2;c++){
    const x=ir.getChannelData(c);
    x[Math.round(rate*(c ? .00181 : .00063))]=1;
    const delays=c?[.83,1.97,3.83,6.17]:[1.13,2.67,4.43,5.21];
    for(const [j,ms] of delays.entries()){
      const n=Math.round(ms*rate/1000),g=[.53,-.42,.49,.37][j];
      const input=x.slice();
      for(let i=0;i<x.length;i++)
        x[i]=-g*input[i]+(i<n?0:input[i-n]+g*x[i-n]);
    }
  }
  return ir;
}
