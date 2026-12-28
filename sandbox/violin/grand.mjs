import {struckStrings,upperBridge} from './piano-physics.mjs?v=10';

// First 240 ms of the bundled samples. Align the five most out-of-phase
// attacks; pan and trim toward a subtle low-left to high-right keyboard.
// [relative delay of R in ms, stereo panner, compensation in dB].
const image = [
  [0,-.195,-.2],[0,.235,-.1],[0,.005,0],[0,.235,-.8],
  [0,-.275,-1.1],[1.837,.175,-.3],[.907,-.25,-.4],[0,-.315,-.8],
  [0,-.205,-.7],[0,-.105,-.5],[.317,-.37,-.4],[-.454,-.285,-.4],
  [.34,-.41,-.3],[0,-.285,0],[0,-.255,-.5],[0,.38,-.4],
];

function place(ctx,source,root){
  const [ms,panning,db]=image[(root-39)/3];
  let stage=source;
  if(ms && ctx.createChannelSplitter){
    const split=ctx.createChannelSplitter(2),pair=ctx.createChannelMerger(2);
    const lag=ctx.createDelay(.005),channel=ms>0?1:0;
    lag.delayTime.value=Math.abs(ms)/1000;
    source.connect(split);
    split.connect(lag,channel).connect(pair,0,channel);
    split.connect(pair,1-channel,1-channel);
    stage=pair;
  }
  if(ctx.createStereoPanner){
    const pan=ctx.createStereoPanner();
    pan.pan.value=panning;
    stage=stage.connect(pan);
  }
  return {stage,trim:10**(db/20)};
}

// Salamander Grand Piano (Yamaha C5), Alexander Holm, via Tone.js.
// https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README
// Independent stereo strikes, spaced a minor third apart. Load the opening
// register first so that playback can start before the full bank arrives.
const roots = [51, 57, 63, 66, 45, 60, 54, 48, 69, 42, 72, 39, 75, 78, 81, 84];
const maxSeconds = 3.75;

function prepare(ctx, audio) {
  const rate = audio.sampleRate, channels = audio.numberOfChannels;
  if (!(audio.duration >= .6 && rate > 0 && (channels === 1 || channels === 2))) return;
  const data = Array.from({length: channels}, (_, ch) => audio.getChannelData(ch));
  // Allow for codec padding. Keep a short lead-in to retain the hammer transient.
  const scan = Math.round(rate * .3);
  let peak = 0;
  for (const channel of data) {
    for (let i = 0; i < scan; i++) peak = Math.max(peak, Math.abs(channel[i]));
  }
  if (!(peak > .0001)) return;
  let onset = 0;
  while (onset < scan && data.every(ch => Math.abs(ch[onset]) < peak * .012)) onset++;
  onset = Math.max(0, onset - Math.round(.003 * rate));

  // Keep both microphone channels phase-aligned and apply the same gain.
  // Measure early energy rather than normalizing the tail of each register.
  const frames = Math.min(audio.length - onset, Math.floor(rate * maxSeconds));
  const buffer = ctx.createBuffer(channels, frames, rate);
  const window = Math.round(rate * .24);
  let energy = 0;
  for (let ch = 0; ch < channels; ch++) {
    const x = data[ch].subarray(onset, onset + frames);
    for (let i = 0; i < x.length; i++) {
      if (i < window) energy += x[i] * x[i];
      peak = Math.max(peak, Math.abs(x[i]));
    }
    buffer.getChannelData(ch).set(x);
  }
  const rms = Math.sqrt(energy / (channels * window));
  if (!Number.isFinite(peak) || !(rms > .0001)) return;
  return {buffer, trim: Math.min(.093 / rms, .52 / peak, 8)};
}

export function createGrand(ctx, output, play) {
  const bank = new Map();
  const models = new Map();
  function model(key, velocity) {
    // Limit synthesis cost and retained PCM even for a long performance.
    const layer=Math.round(velocity*5),id=key*10+layer;
    if(!models.has(id)){
      if(models.size>=24)models.delete(models.keys().next().value);
      models.set(id,struckStrings(ctx,key,Math.max(.15,layer/5)));
    }
    return models.get(id);
  }
  const tops=new Map();
  function brilliance(key){
    if(!tops.has(key))tops.set(key,upperBridge(ctx,key));
    return tops.get(key);
  }
  let index = 0;
  async function load() {
    while (index < roots.length) {
      const key = roots[index++];
      try {
        const response = await fetch(new URL('./grand/' + key + '.mp3', import.meta.url));
        if (!response.ok) continue;
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > 256 * 1024) continue;
        const strike = prepare(ctx, await ctx.decodeAudioData(bytes));
        if (strike) bank.set(key, strike);
      } catch {
        // The concert preset synthesizes missing keys using the hammer model.
      }
    }
  }
  let ready;
  const loadBank = () => ready ??= typeof ctx.decodeAudioData === 'function' && typeof fetch === 'function'
    ? Promise.all(Array.from({length: 4}, load)).then(() => bank.size === roots.length)
    : Promise.resolve(false);

  function note(n, start, duration, offset = 0) {
    const midi = n.midi, velocity = Math.min(1, n.velocity ?? .75);
    if (!Number.isInteger(midi) || midi < 38 || midi > 85 || !(velocity > 0) ||
        !Number.isFinite(start) || !Number.isFinite(duration) || duration <= 0 ||
        !Number.isFinite(offset) || offset < 0) return false;
    const enhanced=n.mode==='grand'||n.mode==='physical';
    const root = 3 * Math.round(midi / 3);
    const generated=n.mode==='physical' || (enhanced && !bank.has(root));
    const strike = generated ? model(midi,velocity) : bank.get(root);
    if (!strike) return false;
    const speed = generated ? 1 : 2 ** ((midi - root) / 12);
    // Offset is in elapsed playback seconds. Seeking into a chord should
    // resume the decaying strings without triggering another hammer strike.
    const motion=enhanced ? n.motion : null;
    const touch=offset>0 ? 0 : Math.min(duration*.2,motion?.offset??0);
    const t = Math.max(ctx.currentTime, start+touch), elapsed = offset + t - (start+touch);
    const available = strike.buffer.duration / speed - elapsed;
    const hold = Math.min(start + duration - t, available - .04);
    if (!(hold > 0)) return false;
    const out = typeof output === 'function' ? output() : output;
    if (!out) return false;
    const source = ctx.createBufferSource();
    source.buffer = strike.buffer;
    source.playbackRate.value = speed;

    const color = ctx.createBiquadFilter();
    color.type = 'lowpass';
    color.Q.value = -2;
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const cap = ctx.sampleRate * .44;
    const body = Math.min(cap, enhanced ? 2300+2*hz+2450*velocity : 1150 + 2 * hz + 1750 * velocity);
    const hammer = Math.min(cap, enhanced ? 3500+7300*velocity**1.25 : 1800 + 6500 * velocity ** 1.5);
    color.frequency.setValueAtTime(body + (hammer - body) * Math.exp(-elapsed / .11), t);
    color.frequency.setTargetAtTime(body, t, .11);

    const pedal=enhanced ? Math.min(1,Math.max(0,n.pedal??.64)) : 0;
    const middle=Math.exp(-(((midi-60)/16)**2));
    const depth=pedal*(.72+.28*middle);
    const ring=enhanced ? Math.min((motion?.limit??.75),(.07+.73*depth)*depth,(available-hold)*.62)
                        : Math.min(.052,hold*.16,(available-hold)*.2);
    const lift=t+hold+ring;
    const release=.21+.14*(84-midi)/46;
    const end=t+Math.min(available,hold+ring+release*(1+depth*.65));
    const envelope=ctx.createGain(), a=envelope.gain;
    const {stage,trim}=enhanced&&!generated ? place(ctx,source,root) : {stage:source,trim:1};
    const level=strike.trim*velocity**1.08*(motion?.gain??1)*trim*(enhanced ? .88 : 1);
    a.setValueAtTime(0,t);
    a.linearRampToValueAtTime(level,t+Math.min(hold/3,elapsed>.005 ? .009 : .002));
    if(enhanced){
      // A sustained key first rings freely, then loses energy rapidly as the
      // damper seats. Keep more of the recorded middle-register decay.
      const bloom=1+.22*depth;
      const holdLevel=level*(1+(bloom-1)*Math.min(1,(hold+elapsed)/.32));
      a.linearRampToValueAtTime(holdLevel,t+hold);
      a.linearRampToValueAtTime(holdLevel*(1-.18*pedal),lift);
      // Gradual damper contact, retaining a longer bass aftersound.
      const cushion=.24+.13*depth+.09*Math.max(0,(60-midi)/22);
      a.exponentialRampToValueAtTime(level*.19,lift+cushion*(end-lift));
    }else a.setValueAtTime(level,lift);
    a.exponentialRampToValueAtTime(level*.002,end-.004);
    a.linearRampToValueAtTime(0,end);
    stage.connect(color).connect(envelope).connect(out);
    play(source, t, end, elapsed * speed);
    // Both voices lose energy above 3 kHz. Excite only
    // the upper bridge modes, much quieter than the primary key attack.
    if(enhanced && elapsed<.005 && hold>.012){
      const partial=ctx.createBufferSource();
      partial.buffer=brilliance(midi);
      const touchGain=ctx.createGain();
      const last=Math.min(end,t+partial.buffer.duration);
      const volume=(generated ? .033 : .022)*velocity**1.53*(motion?.gain??1);
      touchGain.gain.setValueAtTime(volume,t);
      touchGain.gain.setValueAtTime(volume,Math.min(last-.012,t+hold));
      touchGain.gain.linearRampToValueAtTime(0,last);
      partial.connect(touchGain).connect(out);
      play(partial,t,last,0);
    }
    return true;
  }
  return {get ready(){return loadBank()}, count: () => bank.size, note};
}
