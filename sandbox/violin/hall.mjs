// Relative amplitudes, not a note sequence. Rounded, smoothed anchors from
// sustained 80 ms windows in two supplied recordings of the Tsingular demo.
// The lowest register is extrapolated from the G string and nearby D tones.
const target = [
  [55,[65,39,29,18,16,12,10,9,12,19,16,12,9,10,8,7]],
  [62,[75,48,16,19,9,8,7,15,6,9,8,7,11,11,7,9]],
  [64,[81,33,12,20,24,7,19,11,8,16,9,15,9,4,6,5]],
  [66,[79,31,29,10,14,12,11,11,6,23,14,18,5,4,6,7]],
  [67,[61,33,25,21,25,13,31,10,8,36,29,11,5,9,11,9]],
  [69,[79,30,16,12,15,11,8,10,21,19,8,5,4,3,2,1]],
  [71,[74,26,11,8,33,15,16,29,30,13,8,10,3,5,2,1]],
  [73,[88,26,12,12,17,7,8,14,9,5,4,2,2,1,1,1]],
  [74,[81,36,16,24,13,13,12,20,9,16,5,3,1,1,1,1]],
  [76,[81,20,23,22,28,30,10,10,12,3,1,1,1,1,1,1]],
  [78,[73,14,27,18,39,41,10,12,4,2,1,1,2,1,1,1]],
  [79,[63,26,30,26,55,21,15,12,2,2,2,2,1,1,1,1]],
  [81,[80,19,24,12,29,5,7,2,1,1,1,1,1,1,1,1]],
];

// RMS harmonic bands of the bundled VSCO arco samples, 70 ms Hann windows
// at 15 ms intervals over the initial 600 ms. Include vibrato sidebands.
// No per-note analysis on the UI thread during playback.
const source = {
  57:[20,34,17,32,20,8,43,18,29,26,29,6,11,12,5,5],
  60:[63,74,11,13,3,6,6,4,12,3,3,3,3,3,5,3],
  64:[71,29,39,18,14,11,33,9,14,11,9,7,11,8,6,2],
  67:[31,37,55,26,12,45,14,16,23,20,12,9,6,5,4,2],
  69:[41,56,15,18,55,14,16,13,11,26,12,4,4,2,3,2],
  72:[96,17,9,8,9,5,8,8,4,1,1,1,1,1,1,1],
  76:[46,30,34,31,56,27,27,8,14,7,7,2,1,2,1,1],
};

export function hallProfile(midi) {
  const i = target.findIndex(([key]) => key >= midi);
  if (i < 0) return target.at(-1)[1];
  if (!i) return target[0][1];
  const [a, left] = target[i-1], [b, right] = target[i];
  return left.map((v, k) => v + (right[k] - v) * (midi-a)/(b-a));
}

// Small per-key gain offsets (dB) from equal-velocity renders at 44.1/48 kHz.
// Preserve the score dynamics and avoid a jump when the nearest sample changes.
const trim = [-.6,-.6,-1,-1,-1,-1.5,.9,1.9,-2,-2,-1.5,.8,.2,1.5,-1.8,.4,
  .1,-.2,1.2,.3,-.4,0,-.8,.4,0,1];
export function hallTrim(midi){
  return 10**((trim[midi-55]??0)/20);
}

export function hallBands(root, midi, hz) {
  const ref = hallProfile(midi), input = source[root];
  const bands = input.map((v, i) => {
    const f = hz*(i+1);
    // Allow headroom for the bridge resonance and air shelf downstream.
    const extra = (f > 1800 ? 1.3 : 0) + (f > 3500 ? 1 : 0) + (f > 6000 ? 2 : 0);
    const db = 18 * Math.log10((ref[i]+2)/(v+2)) - extra;
    const gain = Math.max(-10, Math.min(9, db));
    return {hz:f, q:Math.max(4, 1.62*(i+1)), gain, weight:Math.abs(gain)*(v+ref[i])};
  });
  return bands.filter(b=>Math.abs(b.gain)>.7 && b.hz<10000)
    .sort((a,b)=>b.weight-a.weight).slice(0,9);
}

// Independent early arrivals and a diffuse field. The recorded ending gave
// approximate 60 dB decay slopes of 2.75 s at 220–440 Hz and 1.65 s at
// 3.5–7 kHz. Fit the slopes, not the waveform. Both channels are synthetic.
export function hallResponse(ctx) {
  const rate=ctx.sampleRate, ir=ctx.createBuffer(2,Math.ceil(rate*2.9),rate);
  const pole = f => 1-Math.exp(-2*Math.PI*f/rate);
  const hp=pole(150),lp=pole(3800),p1=pole(300),p2=pole(1200);
  let seed=38155;
  for(let c=0;c<2;c++) {
    const x=ir.getChannelData(c);
    const taps=c ? [[12.8,.22],[19.9,-.17],[32.5,.15],[45.7,.12],[58.3,-.08]]
                 : [[9.5,.24],[17.1,.17],[24.8,-.16],[39.3,.12],[54.1,.09]];
    const start=Math.ceil(.022*rate);
    let low=0,bass=0,l1=0,l2=0,m1=0,m2=0,energy=0;
    for(let i=start;i<x.length;i++){
      const n=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1;
      const t=(i-start)/rate;
      low+=lp*(n-low);
      bass+=hp*(low-bass);
      const body=low-bass;
      l1+=p1*(body-l1);l2+=p1*(l1-l2);
      m1+=p2*(body-m1);m2+=p2*(m1-m2);
      const y=Math.min(1,t/.024)*(l2*Math.exp(-2.1*t)+(m2-l2)*Math.exp(-3.2*t)
        +(body-m2)*Math.exp(-4*t)+.57*(n-low)*Math.exp(-4.5*t));
      x[i]=y;energy+=y*y;
    }
    const scale=.94/Math.sqrt(energy);
    for(let i=start;i<x.length;i++)x[i]*=scale;
    for(const [ms,level] of taps)x[Math.round(rate*ms/1000)]+=level;
  }
  return ir;
}
