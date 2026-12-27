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
const strings = [55, 62, 69, 76];
function bowed(midi) {
  const i = midi < 60 ? 0 : midi < 67 ? 1 : 2;
  const [a, left] = spectra[i], [b, right] = spectra[i + 1];
  const t = unit((midi - a) / (b - a));
  return left.map((v, k) => v + (right[k] - v) * t);
}

export function createSound(ctx) {
  const waves = new Map(), active = new Map(), strokes = new Map();
  let pressure = .7, distance = 30;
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
  // Leave quiet passages linear. Round off any peaks left by the compressor
  // during the first few milliseconds of a chord.
  const guard = ctx.createWaveShaper();
  guard.curve = Float32Array.from({length: 2049}, (_, i) => {
    const x = i / 1024 - 1;
    return Math.abs(x) < .70 ? x : Math.sign(x) * (.70 + .25 * Math.tanh((Math.abs(x) - .70) / .25));
  });
  limiter.connect(guard).connect(ctx.destination);

  // Both the direct sound and the room tail follow each instrument's fader.
  function bus(part, output) {
    const input = gain(1), mix = gain(levels[part]), wet = gain(levels.room);
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = impulse;
    const direct = gain(1), modes = [];
    if (part === 'violin') {
      // Approximate body modes, not a physical solver. Tsingular violin, Data tab.
      const response = gain(.16);
      for (const hz of [251, 385, 448, 540]) {
        const resonance = filter('bandpass', hz, varnish ? 45 : 63);
        modes.push(resonance);
        input.connect(resonance).connect(response);
      }
      response.connect(direct);
      const bridge = filter('peaking', 2640, 1.05);
      bridge.gain.value = 1.7;
      input.connect(bridge).connect(direct);
    } else input.connect(direct);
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
  function play(source, start, end, offset) {
    active.set(source, start);
    source.onended = () => { active.delete(source); strokes.delete(source); source.disconnect(); };
    if (offset == null) source.start(start);
    else source.start(start, offset);
    source.stop(end);
  }
  function setBow(force = .7, contact = 30) {
    const p = Number.isFinite(force) ? Math.max(.1, Math.min(2, force)) : .7;
    const d = Number.isFinite(contact) ? Math.max(10, Math.min(50, contact)) : 30;
    if (p === pressure && d === distance) return;
    pressure = p;
    distance = d;
    for (const update of strokes.values()) update(true);
  }
  function schedule(part, midi, when, duration, velocity = .75, openMidi) {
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
      const base = openMidi ?? strings.findLast(n => n <= midi) ?? 55;
      const length = 328 * 2 ** ((base - midi) / 12);
      const sustain = unit((duration - .09) / .38);
      const attack = Math.min(duration * .30, (.026 + .019 * sustain) / (.65 + .27 * pressure + .28 * v));
      const peak = .185 * v, off = end + .095;
      const variation = noise();
      a.linearRampToValueAtTime(peak, t + attack);
      a.linearRampToValueAtTime(peak * (.90 + .035 * variation), t + duration * .58);
      a.linearRampToValueAtTime(peak * (.69 + .10 * sustain), end);
      a.setTargetAtTime(0, end, .014 + .006 * sustain);

      // Two paths approximate the bow and the inverted return from the
      // bridge. Round trip = contact / (vibrating length * fundamental).
      const reflected = ctx.createDelay(.01), body = gain(1), hair = gain(1);
      const color = filter('lowpass', 0, -3), hiss = filter('bandpass', 0, 1.1);
      voice.connect(color);
      voice.connect(reflected).connect(gain(-.22)).connect(color);
      color.connect(body).connect(env);
      const update = live => {
        const set = (param, value) => {
          if (live) param.setTargetAtTime(value, ctx.currentTime, .014);
          else param.value = value;
        };
        const near = 1 - unit((distance - 10) / 40), load = Math.sqrt(pressure / 2);
        set(reflected.delayTime, Math.min(.009, distance / (length * hz)));
        set(color.frequency, Math.min(.44 * rate, hz + (1250 + 4400 * near + 3400 * load) * (.64 + .48 * v)));
        set(body.gain, .59 + .72 * load);
        set(hiss.frequency, Math.min(.42 * rate, 1650 + 1850 * near + 510 * load));
        set(hair.gain, .45 + .7 * pressure + .29 * near);
      };
      update(false);
      strokes.set(voice, update);
      color.detune.setValueAtTime(-1150, t);
      color.detune.linearRampToValueAtTime(180, t + attack);
      color.detune.linearRampToValueAtTime(-240, end);
      voice.detune.setValueAtTime(-5 - 4 * variation, t);
      voice.detune.linearRampToValueAtTime(0, t + attack);
      const depth = gain(0);
      lfo.frequency.setValueAtTime(4.95 + .32 * variation, t);
      lfo.frequency.linearRampToValueAtTime(5.76 + .29 * variation, t + .7 * duration);
      lfo.frequency.linearRampToValueAtTime(5.32 + .37 * variation, end);
      const cents = base === midi ? 0 : sustain * (16 + 3 * variation);
      depth.gain.setValueAtTime(0, t + Math.min(.075, .28 * duration));
      depth.gain.linearRampToValueAtTime(cents, t + Math.min(.29, .7 * duration));
      depth.gain.linearRampToValueAtTime(cents * .63, end);
      lfo.connect(depth).connect(voice.detune);
      depth.connect(gain(5)).connect(color.detune);
      const bow = ctx.createBufferSource(), friction = gain(.18);
      bow.buffer = air;
      bow.loop = true;
      friction.gain.setTargetAtTime(.047, t + .58 * attack, .028);
      bow.connect(hiss).connect(friction).connect(hair).connect(env);
      // A little aperiodic pitch drift during a sustained stroke.
      bow.connect(filter('lowpass', 15, -3)).connect(gain(65)).connect(voice.detune);
      play(voice, t, off);
      play(lfo, t, off);
      play(bow, t, off, .5 + .49 * noise());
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
    strokes.clear();
    session = null;
  }
  return {setMix, setVarnish, setBow, schedule, stop};
}
