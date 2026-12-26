// Relative amplitudes 1..24 measured from isolated forte notes in VSCO 2 CE
// (Sam Gossner & Simon Dalzell, CC0). No recordings or external requests.
// https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2/Strings/Solo%20Violin/Arco%20Vib
const spectra = [
  [55, [0.052,0.153,1,0.167,0.415,0.553,0.111,0.189,0.247,0.07,0.184,0.13,0.084,0.16,0.196,0.076,0.069,0.066,0.083,0.084,0.123,0.042,0.128,0.097]],
  [60, [0.75,1,0.199,0.121,0.056,0.078,0.085,0.097,0.21,0.035,0.059,0.036,0.043,0.062,0.062,0.053,0.059,0.044,0.047,0.01,0.013,0.017,0.013,0.008]],
  [67, [0.579,0.796,1,0.455,0.306,0.803,0.277,0.309,0.433,0.398,0.266,0.266,0.144,0.093,0.063,0.041,0.039,0.04,0.031,0.021,0.021,0.012,0.017,0.014]],
  [72, [1,0.213,0.084,0.101,0.092,0.082,0.081,0.09,0.077,0.019,0.015,0.015,0.011,0.019,0.006,0.004,0.004,0.005,0.004,0.004,0.003,0.003,0.003,0.002]],
];
const unit = n => Math.min(1, Math.max(0, n));
function bowed(midi) {
  const i = midi < 60 ? 0 : midi < 67 ? 1 : 2;
  const [a, left] = spectra[i], [b, right] = spectra[i + 1];
  const t = unit((midi - a) / (b - a));
  return left.map((v, k) => v + (right[k] - v) * t);
}

export function createSound(ctx) {
  const waves = new Map(), active = new Map();
  let levels = {violin: .9, piano: .32, room: .3}, varnish = true, session;
  const gain = value => {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  };
  function filter(type, hz, q) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    return node;
  }
  function wave(key, amplitudes) {
    if (!waves.has(key)) {
      const re = new Float32Array(amplitudes.length + 1), im = new Float32Array(re.length);
      // Spread phases to avoid a high, aligned crest on every bow stroke.
      const norm = Math.hypot(...amplitudes);
      amplitudes.forEach((v, i) => {
        const phase = i * (i + 1) * .78;
        re[i + 1] = Math.cos(phase) * v / norm;
        im[i + 1] = Math.sin(phase) * v / norm;
      });
      waves.set(key, ctx.createPeriodicWave(re, im, {disableNormalization: true}));
    }
    return waves.get(key);
  }

  // Short diffuse stereo reflections and a mono source of bow friction.
  const rate = ctx.sampleRate;
  let seed = 917;
  const noise = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2147483648) - 1;
  const air = ctx.createBuffer(1, rate, rate);
  air.getChannelData(0).set(Float32Array.from({length: rate}, noise));
  const impulse = ctx.createBuffer(2, Math.ceil(rate * .92), rate);
  for (let c = 0; c < 2; c++) {
    const x = impulse.getChannelData(c);
    for (let i = Math.floor(rate * .017); i < x.length; i++) {
      x[i] = noise() * Math.exp(-7 * i / rate) * Math.sqrt(24 / rate);
    }
  }
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.ratio.value = 10;
  limiter.knee.value = 6;
  limiter.attack.value = .003;
  limiter.release.value = .15;
  limiter.connect(ctx.destination);

  // Both the direct sound and the room tail follow each instrument's fader.
  function bus(part, output) {
    const input = gain(1), mix = gain(levels[part]), wet = gain(levels.room);
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = impulse;
    const direct = gain(1), modes = [];
    input.connect(direct);
    if (part === 'violin') {
      // Approximate body modes, not a physical solver. Tsingular violin, Data tab.
      const response = gain(.16);
      for (const hz of [251, 385, 448, 540]) {
        const resonance = filter('bandpass', hz, varnish ? 45 : 63);
        modes.push(resonance);
        input.connect(resonance).connect(response);
      }
      response.connect(direct);
    }
    direct.connect(mix).connect(output);
    direct.connect(reverb).connect(wet).connect(mix);
    return {input, mix, wet, modes};
  }
  function open() {
    const output = gain(1);
    output.connect(limiter);
    return {output, violin: bus('violin', output), piano: bus('piano', output)};
  }
  function setMix(violin = .9, piano = .32, room = .3) {
    levels = {violin: unit(violin), piano: unit(piano), room: unit(room)};
    if (!session) return;
    for (const part of ['violin', 'piano']) {
      session[part].mix.gain.setTargetAtTime(levels[part], ctx.currentTime, .006);
      session[part].wet.gain.setTargetAtTime(levels.room, ctx.currentTime, .009);
    }
  }
  function setVarnish(enabled) {
    varnish = Boolean(enabled);
    for (const mode of session?.violin.modes ?? []) {
      mode.Q.setTargetAtTime(varnish ? 45 : 63, ctx.currentTime, .012);
    }
  }
  function play(source, start, end) {
    active.set(source, start);
    source.onended = () => { active.delete(source); source.disconnect(); };
    source.start(start);
    source.stop(end);
  }
  function schedule(part, midi, when, duration, velocity = .75) {
    if (duration <= 0 || velocity <= 0) return;
    session ??= open();
    const hz = 440 * 2 ** ((midi - 69) / 12), v = unit(velocity);
    const t = Math.max(ctx.currentTime, when), end = t + duration;
    const env = gain(0), a = env.gain, out = session[part].input;
    env.connect(out);
    a.setValueAtTime(0, t);
    if (part === 'violin') {
      const voice = ctx.createOscillator(), lfo = ctx.createOscillator();
      voice.setPeriodicWave(wave(midi, bowed(midi)));
      voice.frequency.value = hz;
      const attack = Math.min(duration * .35, .052 - .021 * v);
      const peak = .20 * v, off = end + .078;
      a.linearRampToValueAtTime(peak, t + attack);
      a.linearRampToValueAtTime(peak * .85, end);
      a.setTargetAtTime(0, end, .017);
      const color = filter('lowpass', 1600 + hz, -3);
      color.frequency.setValueAtTime(1600 + hz, t);
      color.frequency.linearRampToValueAtTime(3100 + 3800 * v, t + attack);
      voice.connect(color).connect(env);
      voice.detune.setValueAtTime(-7, t);
      voice.detune.linearRampToValueAtTime(0, t + attack);
      const depth = gain(0);
      lfo.frequency.value = 5.4 + .21 * Math.sin(when * 5);
      depth.gain.setTargetAtTime([55,62,69,76].includes(midi) ? 1 : 15, t + .07, .095);
      lfo.connect(depth).connect(voice.detune);
      const bow = ctx.createBufferSource(), friction = gain(.16);
      bow.buffer = air;
      bow.loop = true;
      friction.gain.setTargetAtTime(.047, t + attack, .037);
      bow.connect(filter('bandpass', 2700, .93)).connect(friction).connect(env);
      for (const source of [voice, lfo, bow]) play(source, t, off);
    } else {
      const peak = .15 * v, attack = Math.min(.006, duration / 3);
      const decay = .18 + Math.min(1.5, 180 / hz);
      a.linearRampToValueAtTime(peak, t + attack);
      a.exponentialRampToValueAtTime(peak * Math.exp(-Math.min(14, (duration - attack) / decay)), end);
      a.setTargetAtTime(0, end, .048);
      const color = filter('lowpass', 1800 + 4200 * v, -3);
      color.frequency.setTargetAtTime(Math.min(4200, 450 + 2.2 * hz), t + attack, .074);
      color.connect(env);
      const timbre = wave('piano', [1,.53,.37,.14,.105,.15,.08,.033,.04,.062,.018,.027,.021]);
      // Two slightly detuned strings share one hammer envelope.
      for (const cents of [-1.8, 1.8]) {
        const voice = ctx.createOscillator();
        voice.setPeriodicWave(timbre);
        voice.frequency.value = hz;
        voice.detune.value = cents;
        voice.connect(gain(.5)).connect(color);
        play(voice, t, end + .22);
      }
    }
  }
  function stop() {
    if (!session) return;
    const now = ctx.currentTime, cut = now + .012, old = session.output;
    old.gain.setValueAtTime(1, now);
    old.gain.linearRampToValueAtTime(0, cut);
    for (const [source, start] of active) source.stop(start >= now ? now : cut);
    active.clear();
    session = null;
  }
  return {setMix, setVarnish, schedule, stop};
}
