import {bowedString} from './bow.mjs?v=10';
import {partials,contours} from './timbre.mjs';
import {roomResponse,stereoPair} from './room.mjs?v=7';
import {hallResponse,hallBands,hallProfile,hallTrim} from './hall.mjs?v=8';
import {createGrand} from './grand.mjs?v=10';
import {openStrings,phrasing} from './piano-physics.mjs?v=10';

// Relative harmonic magnitudes measured on four isolated, manually bowed
// open strings at https://www.tsingular.ru/portfolio/violin/.
const spectra = [
  [55, [100,37,13,13,14,2,11,4,9,24,16,10,0,6,1,1]],
  [62, [100,75,1,48,19,11,43,70,8,22,8,6,7,3,4,1,1,3]],
  [69, [83,100,92,36,48,99,15,7,11,7,12,16,1]],
  [76, [54,35,100,39,35,6,5,8,1]],
];
const unit = n => Math.min(1, Math.max(0, n));
const strings = spectra.map(([midi]) => midi);
// Representative transverse impedances in kg/s within Guettler's ranges.
// The response curves below are empirical, not a friction solver.
const impedance = [0.334,0.186,0.192,0.188];
function bowed(midi) {
  const i = midi < 62 ? 0 : midi < 69 ? 1 : 2;
  const [a, left] = spectra[i], [b, right] = spectra[i + 1];
  const t = unit((midi - a) / (b - a));
  return Array.from({length: Math.max(left.length, right.length)},
    (_, k) => (left[k] ?? 0) * (1 - t) + (right[k] ?? 0) * t);
}

// VSCO 2 CE, Solo Violin Arco Vib f, isolated CC0 notes. Root MIDI key
// and estimated average pitch deviation (cents) in the first three seconds.
// https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2/Strings/Solo%20Violin/Arco%20Vib
const roots = [[55,-2],[57,-2],[60,0],[64,0],[67,7],[69,17],[72,3],[76,16]];
const spaces = {
  hall:   {treble: -2.1, warmth: 1.4, room: 1},
  player: {treble:  1.2, warmth: 2.5, room: .46},
  bridge: {treble:  4.8, warmth: -2.3, room: .10},
};

export function createSound(ctx) {
  const waves = new Map(), active = new Map(), strokes = new Map(), samples = new Map();
  const profiles=new Map();
  let brilliance=.58,matched=false,recital=false,concertHall;
  const mixes = new Map([['hybrid',[.78,.40]],['mix22',[.78,.22]],['mix38',[.62,.38]]]);
  let mixVoice;
  let modern=false, physical = false, legacy = false, studio = true, mic = spaces.hall, volume = .9, vibrato = true;
  const hasSamples = () => samples.size === roots.length;
  let ready;
  const loadViolin = () => ready ??= typeof ctx.decodeAudioData !== 'function' || typeof fetch !== 'function'
    ? Promise.resolve(false)
    : Promise.allSettled(roots.map(async ([root]) => {
        const r = await fetch(new URL('./arco/' + root + '.wav', import.meta.url));
        if (!r.ok) return;
        const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
        if (buffer.duration >= 3.4) samples.set(root, buffer);
      })).then(hasSamples);
  let pressure = .7, distance = 30, speed = .3, tilt = 12;
  let levels = {violin: .9, piano: .32, room: .3}, varnish = true, session;
  let pianoMode='old', pedal=.64, resonance=.58, register;
  const resonanceLevel=()=>pedal*resonance*.91;
  function setPiano(mode='grand',depth=.64,ring=.58){
    pianoMode=['grand','physical'].includes(mode)?mode:'old';
    pedal=unit(depth);resonance=unit(ring);
    session?.piano.strings?.gain.setTargetAtTime(resonanceLevel(),ctx.currentTime,.018);
  }
  const pianoSources=new Set();
  function playKey(source,start,end,offset){
    pianoSources.add(source);
    play(source,start,end,offset);
  }
  const grand = createGrand(ctx, () => session.piano.input, playKey);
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
  const impulse = ctx.createBuffer(2, Math.ceil(rate * 1.42), rate);
  for (let c = 0; c < 2; c++) {
    const x = impulse.getChannelData(c);
    // Decorrelated wall and ceiling arrivals, followed by a diffuse tail.
    for (const [delay, level] of [[.012,.33],[.021,-.23],[.034,.19],[.047,.14]]) {
      x[Math.round(rate * (delay + c * .0019 * Math.sign(level)))] = level;
    }
    for (let i = Math.floor(rate * .027); i < x.length; i++) {
      x[i] += noise() * Math.exp(-5.1 * i / rate) * Math.sqrt(17 / rate);
    }
  }
  const pair=stereoPair(ctx);
  const rooms = {violin: roomResponse(ctx,'violin'), piano: roomResponse(ctx,'piano')};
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
  const master = gain(volume / .9);
  master.connect(limiter).connect(guard).connect(ctx.destination);

  // Both the direct sound and the room tail follow each instrument's fader.
  // Additional damped body resonances between the low modes and bridge hill.
  // Tuned by ear and by register, not measured eigenfrequencies.
  let plate;
  function plateResponse(){
    const ir=ctx.createBuffer(1,Math.ceil(rate*.14),rate),x=ir.getChannelData(0);
    for(const f of [642,712,812,925,1020,1165,1310,1480,1650,1840,2080,2320,
      2510,2710,2920,3180,3470,3690,3910,4170,4460,4780,5270,5830,6460,7250]){
      const w=2*Math.PI*f/rate,r=Math.exp(-w/(f<1800?60:34));
      const a=2*r*Math.cos(w),b=r*r;
      let u=2*(1-r)*(f<1800 ? .19 : .48),v=u*r**-1*Math.cos(w);
      for(let i=0;i<x.length;i++){x[i]+=u;const next=a*u-b*v;v=u;u=next}
    }
    return ir;
  }
  function bus(part, output) {
    const input = gain(1), mix = gain(levels[part]), wet = gain(levels.room);
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    const rich=part==='piano' && pianoMode!=='old';
    const soloHall=(recital||physical) && part==='violin';
    reverb.buffer = soloHall || rich ? (concertHall ??= hallResponse(ctx)) : legacy ? impulse : rooms[part];
    if(soloHall) wet.gain.value=roomSend(levels.room);
    if(rich) wet.gain.value=levels.room*1.16;
    const direct = gain(1), modes = [];
    let strings;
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
      if(modern){
        const plateFilter=ctx.createConvolver();
        plateFilter.normalize=false;
        plateFilter.buffer=plate??=plateResponse();
        input.connect(plateFilter).connect(direct);
      }
      if(physical){
        const edge=filter('peaking',3860,1.3);
        edge.gain.value=6;
        input.connect(bridge).connect(edge).connect(direct);
      }else input.connect(bridge).connect(direct);
    } else if(rich){
      const highpass=filter('highpass',34,-3), bass=filter('lowshelf',145,1);
      const body=filter('peaking',320,.95),presence=filter('peaking',1650,.73);
      const lid=filter('highshelf',3200,1);
      bass.gain.value=1.4;
      body.gain.value=-1.45;
      presence.gain.value=2.3;
      lid.gain.value=3.1;
      // The dry synthetic bridge has no recorded body radiation. Couple it
      // to short, lossy board modes. The C5 samples already include theirs.
      if(pianoMode==='physical'){
        const board=gain(.41);
        for(const [freq,q] of [[91,15],[133,18],[213,25],[317,18],[472,22],[743,13],[1170,11],[2180,7]]){
          input.connect(filter('bandpass',freq,q)).connect(board);
        }
        board.connect(highpass);
      }
      input.connect(highpass).connect(bass).connect(body).connect(presence).connect(lid).connect(direct);
      const resonator=ctx.createConvolver();
      resonator.normalize=false;
      resonator.buffer=register??=openStrings(ctx);
      strings=gain(resonanceLevel());
      lid.connect(resonator).connect(strings).connect(direct);
    } else if (legacy) input.connect(direct);
    else {
      const clarity = filter('highshelf', 2200, 1);
      clarity.gain.value = 2.2;
      input.connect(clarity).connect(direct);
    }
    const amount = gain(mic.room);
    let centre, sides;
    if(matched && part==='violin'){
      const spread=width*mic.room*(recital ? .91 : modern ? .7 : physical ? .87 : 1);
      centre=gain(Math.sqrt(1-spread*spread));
      sides=gain(spread);
      const stereo=ctx.createConvolver();
      stereo.normalize=false;
      stereo.buffer=pair;
      direct.connect(centre).connect(mix);
      direct.connect(stereo).connect(sides).connect(mix);
    }else if (!rich && !legacy && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = part === 'violin' ? -.115 : .105;
      direct.connect(pan).connect(mix);
    } else direct.connect(mix);
    mix.connect(output);
    direct.connect(reverb).connect(wet).connect(amount).connect(mix);
    const taps=[];
    if(part==='violin' && ctx.createStereoPanner){
      for(let i=1;i<=3;i++){
        const d=ctx.createDelay(2),level=gain(legacy?0:echo*repeats**(i-1));
        d.delayTime.value=delay*i;
        const pan=ctx.createStereoPanner();
        pan.pan.value=i%2?.54:-.48;
        direct.connect(d).connect(filter('lowpass',5500/i,-3)).connect(level).connect(pan).connect(mix);
        taps.push({i,delay:d,level});
      }
    }
    return {input, mix, wet, modes, amount, taps, centre, sides, strings};
  }
  // Three finite repeats avoid feedback loops persisting after a seek.
  let echo=.1, delay=.132, repeats=.34;
  function setEcho(level=.1,ms=132,feedback=.34){
    echo=Math.min(.65,unit(level));
    delay=Math.max(.045,Math.min(.6,ms/1000));
    repeats=Math.min(.75,unit(feedback));
    for(const tap of session?.violin.taps??[]){
      tap.delay.delayTime.setTargetAtTime(delay*tap.i,ctx.currentTime,.034);
      tap.level.gain.setTargetAtTime(legacy?0:echo*repeats**(tap.i-1),ctx.currentTime,.012);
    }
  }
  let width=.9;
  function setWidth(value=.9){
    width=Math.min(.96,unit(value));
    const bus=session?.violin;
    if(!bus?.sides)return;
    const spread=width*mic.room*(recital ? .91 : modern ? .7 : physical ? .87 : 1);
    bus.sides.gain.setTargetAtTime(spread,ctx.currentTime,.018);
    bus.centre.gain.setTargetAtTime(Math.sqrt(1-spread*spread),ctx.currentTime,.018);
  }
  function setAir(value=.58){
    brilliance=unit(value);
    if(session)session.airBand.gain.setTargetAtTime(matched?brilliance*6:0,ctx.currentTime,.018);
  }
  function prepare(){
    if(recital || physical || pianoMode!=='old')concertHall??=hallResponse(ctx);
    if(pianoMode!=='old')register??=openStrings(ctx);
  }
  function open() {
    const output = gain(1);
    output.connect(master);
    const treble = filter('highshelf', 3000, 1), warmth = filter('peaking', 520, .75);
    treble.gain.value = mic.treble + (legacy ? 0 : 4.1);
    warmth.gain.value = mic.warmth - (legacy ? 0 : 2.8);
    const airBand=filter('highshelf',6100,1);
    airBand.gain.value=matched?brilliance*6:0;
    warmth.connect(airBand).connect(treble);
    if (legacy) treble.connect(output);
    else {
      // Soft tape-like compression with unity slope near silence.
      const tape = ctx.createWaveShaper();
      tape.oversample = '2x';
      tape.curve = Float32Array.from({length:4097}, (_,i)=>Math.tanh(2.4*(i/2048-1))/2.4);
      treble.connect(tape).connect(output);
    }
    return {output, warmth, treble, airBand, violin: bus('violin', warmth), piano: bus('piano', output)};
  }
  function setSpace(position = 'hall', level = .9, vibrate = true) {
    mic = Object.hasOwn(spaces, position) ? spaces[position] : spaces.hall;
    volume = Number.isFinite(level) ? unit(level) : .9;
    vibrato = Boolean(vibrate);
    master.gain.setTargetAtTime(volume / .9, ctx.currentTime, .008);
    if (!session) return;
    setWidth(width);
    session.treble.gain.setTargetAtTime(mic.treble + (legacy ? 0 : 4.1), ctx.currentTime, .018);
    session.warmth.gain.setTargetAtTime(mic.warmth - (legacy ? 0 : 2.8), ctx.currentTime, .018);
    for (const part of ['violin', 'piano']) {
      session[part].amount.gain.setTargetAtTime(mic.room, ctx.currentTime, .02);
    }
    for (const stroke of strokes.values()) stroke.expression(true);
  }
  // The hall return rises faster near the top of its range. Preserve
  // the piano level and the earlier comparison presets.
  const roomSend = x => x*(1.15+.34*x);
  function setTone(mode) {
    mixVoice = mixes.get(mode);
    recital = mode === 'hall';
    matched = !!mixVoice || recital || mode === 'concert' || mode === 'bow' || mode === 'bow10';
    legacy = mode === 'legacy';
    modern = mode === 'bow10';
    physical = !!mixVoice || modern || mode === 'bow';
    studio = !physical && mode !== 'model';
    for (const stroke of strokes.values()) stroke.expression(true);
  }
  function setMix(violin = .9, piano = .32, room = .3) {
    levels = {violin: unit(violin), piano: unit(piano), room: unit(room)};
    if (!session) return;
    for (const part of ['violin', 'piano']) {
      session[part].mix.gain.setTargetAtTime(levels[part], ctx.currentTime, .006);
      const send = part==='violin' && (recital||physical) ? roomSend(levels.room)
        : part==='piano' && pianoMode!=='old' ? levels.room*1.16 : levels.room;
      session[part].wet.gain.setTargetAtTime(send, ctx.currentTime, .009);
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
    source.onended = () => { active.delete(source); pianoSources.delete(source); strokes.delete(source); source.disconnect(); };
    if (offset == null) source.start(start);
    else source.start(start, offset);
    source.stop(end);
  }
  function setBow(force = .7, contact = 30, velocity = .3, roll = 12) {
    const p = Number.isFinite(force) ? Math.max(.1, Math.min(2, force)) : .7;
    const d = Number.isFinite(contact) ? Math.max(10, Math.min(50, contact)) : 30;
    const s = Number.isFinite(velocity) ? Math.max(.1, Math.min(.7, velocity)) : .3;
    const angle = Number.isFinite(roll) ? Math.max(0, Math.min(35, roll)) : 12;
    if (p === pressure && d === distance && s === speed && angle === tilt) return;
    pressure = p;
    distance = d;
    speed = s;
    tilt = angle;
    for (const stroke of strokes.values()) stroke.bow(true);
  }
  function schedule(part, midi, when, duration, velocity = .75, openMidi, offset = 0, motion) {
    if (duration <= 0 || velocity <= 0) return;
    if(session?.released)stop();
    session ??= open();
    const hz = 440 * 2 ** ((midi - 69) / 12), v = unit(velocity);
    const t = Math.max(ctx.currentTime, when), end = t + duration;
    if(part==='piano'){
      if(when+duration<=ctx.currentTime)return;
      if(grand.note({midi,velocity:v,mode:pianoMode,pedal,motion},when,duration,offset))return;
      // Do not retrigger a synthetic attack on a silent, expired key.
      if(offset+t-when>.005)return;
    }
    const env = gain(0), a = env.gain, out = session[part].input;
    env.connect(out);
    a.setValueAtTime(0, t);
    if (part === 'violin') {
      function shape(source,bands,dest){
        let stage=source;
        for(const band of bands){
          if(band.hz>=rate*.44)continue;
          const eq=filter('peaking',band.hz,band.q);
          eq.gain.value=band.gain;
          stage=stage.connect(eq);
        }
        stage.connect(dest);
      }
      const target=recital||physical ? hallProfile(midi) : bowed(midi);
      const voice = physical ? ctx.createBufferSource() : ctx.createOscillator(), lfo = ctx.createOscillator();
      const base = openMidi ?? strings.findLast(n => n <= midi) ?? 55;
      const length = 328 * 2 ** ((base - midi) / 12);
      if(physical){
        const buffer=ctx.createBuffer(1,Math.ceil(rate*Math.min(duration+.12,2.4)),rate);
        bowedString(buffer.getChannelData(0),rate,hz,distance/length,pressure,speed,
          impedance[strings.indexOf(base)]??.199,tilt,base!==midi,4.3,modern,modern ? 6*noise() : 0);
        if(duration>2.25){
          const x=buffer.getChannelData(0),start=Math.round(.8*rate);
          const finish=start+Math.round(Math.round(hz)*rate/hz),fade=Math.round(.024*rate);
          for(let i=0;i<fade;i++){
            const w=.5-.5*Math.cos(Math.PI*i/(fade-1));
            x[finish-fade+i]=(1-w)*x[finish-fade+i]+w*x[start-fade+i];
          }
          voice.loop=true;voice.loopStart=start/rate;voice.loopEnd=finish/rate;
        }
        voice.buffer=buffer;
      }else{
        voice.setPeriodicWave(wave(recital ? 'hall'+midi : midi, target));
        voice.frequency.value=hz;
      }
      const sustain = unit((duration - .09) / .38);
      const drag = Math.sqrt((impedance[strings.indexOf(base)] ?? .192) / .192);
      const natural = !legacy && studio && (openMidi == null || vibrato) && hasSamples() && midi<=80;
      const attack = natural ? Math.min(duration*.13,.008+.005*sustain) : Math.min(duration * .30, drag * (.024 + .018 * sustain) /
        (.48 + .27 * pressure + .28 * v + .57 * speed));
      const peak = .185 * v * (modern ? .96 : 1), off = end + (natural ? .16 : .095);
      const variation = noise();
      a.linearRampToValueAtTime(peak, t + attack);
      if(recital && natural){
        // A little pressure relief after catching the string, followed by
        // a swell on longer strokes. Short notes keep a single accent.
        a.linearRampToValueAtTime(peak*(.86+.04*variation),t+.29*duration);
        a.linearRampToValueAtTime(peak*(.83+.18*sustain-.06*variation),t+.67*duration);
      }else a.linearRampToValueAtTime(peak * (.90 + .035 * variation), t + duration * .58);
      a.linearRampToValueAtTime(peak * (.69 + .10 * sustain), end);
      a.setTargetAtTime(0, end, natural ? .024 + .006*sustain : .014 + .006 * sustain);

      // Two paths approximate the bow and the inverted return from the
      // bridge. Round trip = contact / (vibrating length * fundamental).
      const reflected = ctx.createDelay(.01), body = gain(1), hair = gain(1);
      const color = filter('lowpass', 0, -3), hiss = filter('bandpass', 0, 1.1);
      const blend = gain(1), model = gain(1), vibratoDepth = gain(1);
      if(modern){
        const bands=contours(partials(voice.buffer.getChannelData(0),rate,hz,12),target,hz);
        const bell=(key,width)=>Math.exp(-(((midi-key)/width)**2));
        const presence=4.7*bell(65,5)-1.1-6.2*bell(62,1.55)-.4*bell(67,1.5);
        const sheen=2+7*bell(67,1.6)-4*bell(62,1.5);
        bands.push({hz:3130,q:.94,gain:presence},{hz:7270,q:.83,gain:sheen});
        // Broad register correction plus narrow residuals at the partials.
        for(const [key,h,db] of [[62,2,-5],[62,3,-10],[62,4,-9],[64,7,2],[64,10,10],
          [67,2,6],[67,3,5],[67,6,6],[67,10,6],[74,2,-9],[74,4,-8],[74,8,7],[76,3,-4]]){
          const gain=db*Math.exp(-(((midi-key)/1.32)**2));
          if(Math.abs(gain)>.7)bands.push({hz:hz*h,q:Math.max(6,h*1.65),gain});
        }
        shape(voice,bands,model);
      }else if(physical)shape(voice,contours(partials(voice.buffer.getChannelData(0),rate,hz,12),target,hz),model);
      else voice.connect(model);
      model.connect(blend);
      // Use the closest isolated note. Fall back to the harmonic model for
      // missing samples and the high register, rather than speeding up the bow.
      // The lowest G sample has almost no fundamental. Pitch down the
      // neighbouring A3 by at most two semitones for a fuller low register.
      const [root, correction] = (recital || mixVoice) && midi<=56 ? roots[1] : roots.reduce((best, item) =>
        Math.abs(item[0] - midi) < Math.abs(best[0] - midi) ? item : best);
      const recording = (!physical || (mixVoice && hasSamples() && midi<=80)) && Math.abs(midi - root) <= 4 && samples.get(root);
      const arco = recording ? gain(0) : null;
      if (arco) {
        const sample = ctx.createBufferSource();
        sample.buffer = recording;
        sample.loop = true;
        sample.loopStart = 1.4;
        sample.loopEnd = 3.4;
        sample.playbackRate.value = 2 ** ((midi - root - correction / 100) / 12);
        if(recital || mixVoice){
          shape(sample,hallBands(root,midi,hz),arco);
        }else if(matched&&recording.getChannelData){
          if(!profiles.has(root)){
            const data=recording.getChannelData(0);
            profiles.set(root,partials(data.subarray(Math.floor(rate*.18),Math.floor(rate*1.35)),rate,
              440*2**((root+correction/100-69)/12),12));
          }
          shape(sample,contours(profiles.get(root),target,hz),arco);
        }else sample.connect(arco);
        if(mixVoice){
          // Soften only the recorded layer. Web Audio lowpass Q is in dB.
          arco.connect(gain(.38)).connect(blend);
          arco.connect(filter('lowpass',3400,-3.01)).connect(gain(.62)).connect(blend);
        }else arco.connect(blend);
        // Short strokes catch the attack slightly later, especially the
        // slower G4 sample. The original player's vibrato is already present.
        const lead = (1 - sustain) * (root === 67 ? .062 : .018);
        // Keep real bow transients and avoid identical repeated strokes.
        const alternate = matched && offset<.005 && duration<.36 && variation>.15;
        const entry=alternate ? .15+.31*variation : lead+(natural ? .014*(1+variation) : 0);
        let pos=entry;
        if(recital || mixVoice){
          // Change fingers without reattacking the string on each step.
          const prev=session.lastStroke;
          const linked=prev && t-prev.end>=-.008 && t-prev.end<.05 &&
            midi!==prev.midi && Math.abs(midi-prev.midi)<=4 && openMidi==null;
          if(offset>.005){
            const seek=offset*sample.playbackRate.value;
            pos=seek>=3.4 ? 1.4+(seek-1.4)%2 : seek;
          }else if(linked){
            pos=.26+.12*variation;
            const glide=Math.min(.036,duration*.18);
            sample.detune.setValueAtTime(Math.sign(prev.midi-midi)*(18+7*variation),t);
            sample.detune.linearRampToValueAtTime(0,t+glide);
          }
          session.lastStroke={midi,end};
        }
        play(sample, t, off, pos);
      }
      const expression = live => {
        const manual = openMidi != null, finger = !manual || vibrato;
        const useSample = (studio || mixVoice) && arco && finger;
        const set = (node, value) => {
          if (live) node.gain.setTargetAtTime(value, ctx.currentTime, .012);
          else node.gain.value = value;
        };
        // Mono arco files have 0.14 RMS, the normalized model about 0.707.
        // Keep independent layer gains. Missing recordings leave v9 at unity.
        set(model, useSample ? (mixVoice ? mixVoice[0] : legacy ? .245 : 0) : 1);
        if (arco) {
          const level = (recital || mixVoice) ? 4.55*hallTrim(midi) : legacy ? 4.87 : 4.55;
          set(arco, useSample ? level * (mixVoice?.[1] ?? 1) : 0);
        }
        set(vibratoDepth, finger ? 1 : 0);
      };
      expression(false);
      blend.connect(color);
      blend.connect(reflected).connect(gain(natural ? -.065 : -.22)).connect(color);
      const ribbon = filter('highshelf', 3350, 1);
      color.connect(ribbon).connect(body).connect(env);
      const update = live => {
        const set = (param, value) => {
          if (live) param.setTargetAtTime(value, ctx.currentTime, .014);
          else param.value = value;
        };
        const near = 1 - unit((distance - 10) / 40), load = Math.sqrt(pressure / 2);
        set(reflected.delayTime, Math.min(.009, distance / (length * hz)));
        set(color.frequency, Math.min(.44 * rate, hz + (natural ? 4250 : modern ? 1250 : 0) + (1250 + 4400 * near + 3400 * load) * (.64 + .48 * v)));
        // Narrower hair contact favours higher partials. The speed affects
        // drive and the share of friction noise without changing pitch.
        set(ribbon.gain, 7.4 * (Math.sin(tilt * Math.PI / 180) - .208));
        set(body.gain, (.59 + .72 * load) * Math.pow(speed / .3, .36));
        set(hiss.frequency, Math.min(.42 * rate, 1650 + 1850 * near + 510 * load));
        set(hair.gain, (natural ? .16 : 1) * (.45 + .7 * pressure + .29 * near) * (.8 + .2 * drag) * (.74 + .26 * Math.sqrt(speed / .3)));
      };
      update(false);
      strokes.set(voice, {bow: update, expression});
      color.detune.setValueAtTime(natural ? -110 : -1150, t);
      color.detune.linearRampToValueAtTime(180, t + attack);
      color.detune.linearRampToValueAtTime(-240, end);
      voice.detune.setValueAtTime(-5 - 4 * variation, t);
      voice.detune.linearRampToValueAtTime(0, t + attack);
      const depth = gain(0);
      lfo.frequency.setValueAtTime(4.95 + .32 * variation, t);
      lfo.frequency.linearRampToValueAtTime(5.76 + .29 * variation, t + .7 * duration);
      lfo.frequency.linearRampToValueAtTime(5.32 + .37 * variation, end);
      const cents = base === midi && openMidi == null ? 0 : sustain * (16 + 3 * variation);
      depth.gain.setValueAtTime(0, t + Math.min(.075, .28 * duration));
      depth.gain.linearRampToValueAtTime(cents, t + Math.min(.29, .7 * duration));
      depth.gain.linearRampToValueAtTime(cents * .63, end);
      lfo.connect(depth).connect(vibratoDepth).connect(voice.detune);
      vibratoDepth.connect(gain(5)).connect(color.detune);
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
        playKey(voice, t, end + .22);
      }
    }
  }
  // Releasing the bow stops excitation, but the hall is still audible.
  // Stop/seek always cut the whole bus, including any previous reflections.
  function release() {
    if(!session)return;
    session.released=true;
    const t=ctx.currentTime;
    session.violin.input.gain.setTargetAtTime(0,t,.016);
    for(const [source,start] of active){
      if(start>=t)source.stop(t);
      else if(!pianoSources.has(source))source.stop(t+.12);
    }
  }
  function stop() {
    if (!session) return;
    const now = ctx.currentTime, cut = now + .012, old = session.output;
    old.gain.setValueAtTime(1, now);
    old.gain.linearRampToValueAtTime(0, cut);
    for (const [source, start] of active) source.stop(start >= now ? now : cut);
    active.clear();
    pianoSources.clear();
    strokes.clear();
    session = null;
  }
  return {prepare,setPiano,phrasing,setWidth, setAir, setEcho, setMix, setVarnish, setBow, setTone, setSpace, schedule, release, stop, hasSamples,
    get ready(){return loadViolin()},
    get grandReady(){return grand.ready}, grandCount: grand.count};
}
