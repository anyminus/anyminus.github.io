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
        // A missing or undecodable key falls back to the caller's piano.
      }
    }
  }
  const ready = typeof ctx.decodeAudioData === 'function' && typeof fetch === 'function'
    ? Promise.all(Array.from({length: 4}, load)).then(() => bank.size === roots.length)
    : Promise.resolve(false);

  function note(n, start, duration, offset = 0) {
    const midi = n.midi, velocity = Math.min(1, n.velocity ?? .75);
    if (!Number.isInteger(midi) || midi < 38 || midi > 85 || !(velocity > 0) ||
        !Number.isFinite(start) || !Number.isFinite(duration) || duration <= 0 ||
        !Number.isFinite(offset) || offset < 0) return false;
    const root = 3 * Math.round(midi / 3);
    const strike = bank.get(root);
    if (!strike) return false;
    const speed = 2 ** ((midi - root) / 12);
    // Offset is in elapsed playback seconds. Seeking into a chord should
    // resume the decaying strings without triggering another hammer strike.
    const t = Math.max(ctx.currentTime, start), elapsed = offset + t - start;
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
    const body = Math.min(cap, 1150 + 2 * hz + 1750 * velocity);
    const hammer = Math.min(cap, 1800 + 6500 * velocity ** 1.5);
    color.frequency.setValueAtTime(body + (hammer - body) * Math.exp(-elapsed / .11), t);
    color.frequency.setTargetAtTime(body, t, .11);

    // Partial pedal: bass strings bleed briefly across the next attack.
    // Preserve the natural decay until the damper returns to the string.
    const pedal = Math.min(.052, hold * .16, (available - hold) * .2);
    const lift = t + hold + pedal;
    const end = t + Math.min(available, hold + pedal + .21 + .14 * (84 - midi) / 46);
    const envelope = ctx.createGain(), a = envelope.gain;
    const level = strike.trim * velocity ** 1.08;
    a.setValueAtTime(0, t);
    a.linearRampToValueAtTime(level, t + Math.min(hold / 3, elapsed > .005 ? .009 : .002));
    a.setValueAtTime(level, lift);
    a.exponentialRampToValueAtTime(level * .002, end - .004);
    a.linearRampToValueAtTime(0, end);
    source.connect(color).connect(envelope).connect(out);
    play(source, t, end, elapsed * speed);
    return true;
  }
  return {ready, count: () => bank.size, note};
}
