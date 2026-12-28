// Reduced grand piano for real-time Web Audio. Parameters below are voicing
// choices, not a reconstruction of any specific piano or a plate FEM.
// Hammer, stiff strings and bridge: Chabassier et al., JASA 134, 648 (2013).
// https://doi.org/10.1121/1.4809649
const hz = key => 440*2**((key-69)/12);
const clamp = x => Math.max(0,Math.min(1,x));

export function hammerStrike(rate,key,velocity) {
  // A mass strikes a compliant string termination. Solve the nonlinear felt
  // force against the two outgoing string waves with implicit compression.
  // The hammer is free to rebound; the felt cannot pull on the string.
  const register=clamp((key-38)/47);
  const mass=.011-.0058*register, stiffness=2.2e10*2**(register*2.9);
  const load=2*(18-4*register);
  const n=Math.ceil(rate*.008),force=new Float32Array(n);
  let speed=.55+4.5*velocity**1.5, compression=0;
  for(let i=0;i<n;i++){
    const next=compression+speed/rate;
    if(next<=0) break;
    const compliance=1/(rate*load)+1/(mass*rate*rate);
    const k=stiffness*(1+.08*Math.max(-2,speed));
    let x=next;
    for(let j=0;j<5;j++){
      const c=compliance*k*x*x;
      x-=(x*(1+c)-next)/(1+3*c);
    }
    const f=k*x*x*x;
    speed-=f/(mass*rate);
    force[i]=f;
    compression=x;
  }
  return force;
}

// Approximate radiation targets by register. The first 240 ms of the
// bundled individual C5 samples give the relative RMS harmonic magnitudes.
// Only these rounded scalars are used by the physical mode, no sample PCM.
const colour=[
 [46,76,26,19,17,11,10,1,7,8,6,3,8,7,9,3],
 [66,62,29,11,14,11,16,1,3,7,3,4,6,6,2,1],
 [64,55,34,15,18,23,11,2,9,7,8,3,3,10,4,2],
 [84,47,18,14,11,8,5,1,3,4,2,2,1,3,3,1],
 [72,48,41,17,7,13,10,2,9,6,4,6,3,1,2,1],
 [70,52,21,20,15,14,30,2,5,5,3,4,2,1,1,1],
 [64,63,28,23,13,10,10,3,7,2,1,1,1,0,0,0],
 [67,70,9,14,11,6,7,1,1,2,1,0,0,0,0,0],
 [69,65,20,14,10,6,14,5,1,2,0,0,0,0,0,0],
 [84,48,18,10,3,5,7,3],[95,27,12,6,3,3,3,1],
 [98,9,14,4,4,4],[99,12,4,4,4],[100,6,2,1],[96,23,3,3],[94,20,3]
];

// Modal synthesis: excite each mode with the same force at the actual
// contact fraction, and read the bridge force at the fixed end. A second
// slightly detuned string gives different beats for different partials.
export function struckStrings(ctx,key,velocity) {
  const rate=Math.min(24000,ctx.sampleRate);
  const f=hz(key), register=clamp((key-38)/47);
  const length=Math.ceil(rate*(2.85-.92*register));
  const audio=ctx.createBuffer(2,length,rate);
  const l=audio.getChannelData(0),r=audio.getChannelData(1);
  const B=.00012+.00013*(1-register)**6+.0021*register**5;
  const force=hammerStrike(rate,key,velocity);
  const strike=.128-.035*register, spread=.61+.73*register;
  const profile=colour[Math.round(key/3)-13];
  const calibration=hammerStrike(rate,key,.6);
  const impulse=calibration.reduce((sum,v)=>sum+v,0);
  // Correct the nominal hammer's spectral rolloff only partially. Hard and
  // soft hits still produce different spectra at the same output level.
  const count=Math.min(42,Math.floor(rate*.42/f));
  for(let h=1;h<=count;h++) {
    const freq=f*h*Math.sqrt((1+B*h*h)/(1+B));
    if(freq>=rate*.44)break;
    // Two families of transverse modes share a bridge, with different
    // loss rates for the prompt and aftersound components.
    const coupling=Math.sin(Math.PI*h*strike);
    const radiation=.45+.55*freq/(freq+180);
    let real=0,imag=0;
    for(let i=0;i<calibration.length;i++){
      const phase=2*Math.PI*freq*i/rate;
      real+=calibration[i]*Math.cos(phase);
      imag+=calibration[i]*Math.sin(phase);
    }
    const field=Math.hypot(real,imag)/impulse;
    const raw=coupling*radiation/Math.pow(h,.84);
    const target=(profile[h-1]??(1.7*16/h))*Math.sign(raw)/100;
    const level=.13*raw+.34*target/Math.max(.016,field);
    const loss=1.26+.00165*freq+.12*h+.32*Math.sin(h*2.3+key);
    // Treble unisons have a third, weakly coupled string.
    const unison=key>=53 ? 3 : 2;
    for(let j=0;j<unison;j++){
      const delta=(j===2 ? .11 : j?1:-1)*spread*(1+.17*Math.sin(h*4.3+key));
      const w=2*Math.PI*freq*2**(delta/1200)/rate;
      const pole=Math.exp(-loss*(j===2 ? .73 : j ? .53 : 1.2)/rate);
      const a=2*pole*Math.cos(w),b=pole*pole;
      const amp=level*(j===2 ? .34 : j ? .45 : 1)*Math.sin(w)/impulse;
      // Bridge acceleration includes a weak short path from the hammer.
      const shock=amp*(1.4+freq/420)*Math.min(1,freq/1200)*velocity*.22;
      const pan=.27*(register-.45)+.13*Math.sin(h*1.6+key)+(j===2 ? -.19 : j ? .19 : -.12);
      const gL=Math.sqrt(1-pan),gR=Math.sqrt(1+pan);
      let u=0,v=0;
      const end=Math.min(length,Math.ceil(-8/Math.log(pole)));
      let i=0;
      for(;i<Math.min(end,force.length);i++){
        const s=a*u-b*v+(force[i]*amp + shock*(force[i]-(force[i-1]??0)));
        v=u;u=s;
        l[i]+=s*gL;r[i]+=s*gR;
      }
      // The hammer has left the strings. Keep the much longer free decay
      // loop free of force lookups, especially on slower mobile CPUs.
      for(;i<end;i++){
        const s=a*u-b*v;
        v=u;u=s;
        l[i]+=s*gL;r[i]+=s*gR;
      }
    }
  }
  // The hammer also excites a short broadband knock through the board.
  // High-pass the attack noise so the bass does not thump on a loud chord.
  let seed=key*61777,last=0,low=0;
  for(let i=0;i<rate*.035;i++){
    const noise=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
    low+=.51*(noise-low);
    const hit=(low-.49*last)*Math.exp(-i/(rate*.008))*.13*velocity;
    l[i]+=hit;r[i]+=hit*.82;last=low;
  }
  let peak=0,power=0;
  const scan=Math.round(rate*.24);
  for(let i=0;i<length;i++){
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    if(i<scan)power+=l[i]*l[i]+r[i]*r[i];
  }
  const trim=Math.min(.093/Math.sqrt(power/(2*scan)+1e-12),.52/(peak+1e-12));
  for(let i=0;i<length;i++){l[i]*=trim;r[i]*=trim}
  return {buffer:audio,trim:1};
}

// A short bank of upper stiff-string partials radiating in two directions.
// The recorded note carries all low modes, the attack and its own decay.
export function upperBridge(ctx,key){
  const rate=Math.min(24000,ctx.sampleRate);
  const buffer=ctx.createBuffer(2,Math.ceil(rate*.32),rate);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  const f=hz(key),register=clamp((key-38)/47);
  const stiffness=.00012+.00013*(1-register)**6+.0021*register**5;
  let energy=0;
  for(let h=3;h<85;h++){
    const freq=f*h*Math.sqrt((1+stiffness*h*h)/(1+stiffness));
    if(freq<2550)continue;
    if(freq>Math.min(8000,.42*rate))break;
    const w=2*Math.PI*freq/rate,pole=Math.exp(-(15+.004*freq)/rate);
    const a=2*pole*Math.cos(w),b=pole*pole;
    const strike=Math.sin(Math.PI*h*(.128-.035*register));
    const amp=strike*(2550/freq)**1.68;
    const pan=.52*Math.sin(1.7*h+key);
    let u=amp*Math.sin(h),v=amp*Math.sin(h-w)/pole;
    for(let i=0;i<left.length;i++){
      const s=a*u-b*v;v=u;u=s;
      left[i]+=(1-pan)*s;right[i]+=(1+pan)*s;
    }
  }
  for(let i=0;i<left.length;i++){
    const fade=Math.min(1,i/(.004*rate),(left.length-1-i)/(.012*rate));
    left[i]*=fade;right[i]*=fade;
    energy+=left[i]*left[i]+right[i]*right[i];
  }
  const scale=Math.min(2,.12/Math.sqrt(energy/(2*left.length)+1e-10));
  for(let i=0;i<left.length;i++){left[i]*=scale;right[i]*=scale}
  return buffer;
}

// Parallel damped string modes driven by the *actual* mix of struck keys.
// Compute the equivalent stereo impulse once, not 88 filter nodes per key.
// Analytic pole placement inspired by Zambon, Lehtonen & Bank, DAFx-08
// https://www.dafx.de/paper-archive/2008/papers/dafx08_37.pdf
export function openStrings(ctx) {
  const rate=ctx.sampleRate, size=Math.ceil(rate*1.32);
  const impulse=ctx.createBuffer(2,size,rate);
  for(let c=0;c<2;c++){
    const x=impulse.getChannelData(c);
    for(let k=21;k<=108;k++){
      const f=hz(k)*(1+(c?1:-1)*.00072);
      if(f>rate*.41)break;
      const band=Math.exp(-(((k-64)/29)**2));
      const decay=5.1+2.7*(1-band)+f*.0015;
      const w=2*Math.PI*f/rate, pole=Math.exp(-decay/rate);
      const a=2*pole*Math.cos(w),b=pole*pole;
      const strength=2*(1-pole)*(.19+.86*band)*(1+.11*Math.cos(2.1*k+c));
      let u=strength,v=strength*Math.cos(w)/pole;
      const end=Math.min(size,Math.ceil(7*rate/decay));
      for(let i=0;i<end;i++){
        x[i]+=u;
        const s=a*u-b*v;v=u;u=s;
      }
    }
  }
  return impulse;
}

// Find simultaneous attacks and the next bass/phrase boundary in score
// seconds. Re-pedal on the next bass, with no change to the transport clock.
export function phrasing(score,i,rate){
  const n=score[i],at=n.start;
  let left=i,right=i+1;
  while(left>0 && at-score[left-1].start<.008)left--;
  while(right<score.length && score[right].start-at<.008)right++;
  let rank=0,top=true;
  for(let j=left;j<right;j++){
    if(score[j].midi<n.midi)rank++;
    if(score[j].midi>n.midi)top=false;
  }
  const bass=n.midi<=52, chord=right-left>1;
  const offset=Math.min(.012,rank*.0034)+.0015*(1+Math.sin(17*i));
  let limit=.75;
  for(let j=right;j<score.length;j++){
    const next=score[j],gap=(next.start-at-n.duration)/rate;
    if(gap>limit)break;
    if(next.midi===n.midi || next.midi<=52 ||
        (Math.abs(next.midi-n.midi)===1 && gap>=-.01)){
      limit=Math.max(.018,gap+.026);
      break;
    }
  }
  return {offset,limit,gain:(bass?1.04:chord?(top?1.07:.91):.97)*(1+.025*Math.sin(i*3.93))};
}
