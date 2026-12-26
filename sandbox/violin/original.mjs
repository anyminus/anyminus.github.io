// The bookmark is self-contained. Only numeric note data enters its payload.
// Delta time and length are in 5 ms units; the high pitch bit marks piano.
function pack(score) {
  const list = [];
  for (const part of ['violin', 'piano']) {
    for (const {start, duration, midi, velocity} of score[part]) {
      if (!Number.isInteger(midi) || midi < 0 || midi > 127 ||
          !Number.isFinite(start) || start < 0 || start > 7200 ||
          !Number.isFinite(duration) || duration <= 0 || duration > 160 ||
          !Number.isFinite(velocity) || velocity < 0 || velocity > 1) throw Error('Ошибка в партии');
      if (part === 'violin' && (midi < 55 || midi > 76)) throw Error('Диапазон клавиш G3–E5');
      list.push([Math.round(start * 200), Math.max(1, Math.round(duration * 200)),
        midi + (part === 'piano' ? 128 : 0), Math.round(velocity * 127)]);
    }
  }
  let data = '', last = 0;
  function number(n) {
    while (n > 127) { data += String.fromCharCode((n & 127) | 128); n >>= 7; }
    data += String.fromCharCode(n);
  }
  if (!Number.isFinite(score.duration) || score.duration <= 0 || score.duration > 7200) {
    throw Error('Ошибка длительности');
  }
  number(Math.round(score.duration * 200));
  for (const [at, length, pitch, level] of list.sort((a, b) => a[0] - b[0])) {
    number(at - last);
    number(length);
    data += String.fromCharCode(pitch, level);
    last = at;
  }
  return btoa(data);
}

// No imports, page internals, network or storage. Run only on the named simulator.
function panel(payload) {
  const target = () => location.origin === 'https://www.tsingular.ru' && location.pathname === '/portfolio/violin/';
  if (!target() || self !== top || !document.body || document.getElementById('am-violin-player')) return;
  const bytes = atob(payload), v = [], p = [];
  let index = 0, time = 0;
  function read() {
    const n = bytes.charCodeAt(index++);
    if (!Number.isFinite(n)) throw Error('Неполная партия');
    return n;
  }
  function num() {
    let x = 0;
    for (let i = 0; i < 3; i++) {
      const b = read();
      x |= (b & 127) << (i * 7);
      if (b < 128) return x;
    }
    throw Error('Ошибка времени');
  }
  const duration = num() / 200;
  while (index < bytes.length) {
    time += num();
    const length = num(), pitch = read(), velocity = read();
    if (pitch < 128 && (pitch < 55 || pitch > 76)) return;
    (pitch < 128 ? v : p).push([time / 200, (time + length) / 200, pitch & 127, velocity / 127]);
  }
  const host = document.createElement('div');
  host.id = 'am-violin-player';
  host.style.cssText = 'position:fixed;top:12px;left:12px;max-width:calc(100vw - 24px);z-index:2147483647';
  const root = host.attachShadow({mode: 'open'});
  function add(tag, label, css) {
    const el = document.createElement(tag);
    el.textContent = label;
    el.style.cssText = css;
    box.append(el);
    return el;
  }
  const box = document.createElement('section');
  box.style.cssText = 'font:14px system-ui;color:white;background:#171422f5;padding:12px;border-radius:16px;display:flex;flex-wrap:wrap;align-items:center;gap:9px;max-width:355px;box-shadow:0 8px 35px #0006';
  root.append(box);
  const btn = 'font:inherit;font-weight:600;border:0;border-radius:10px;background:#393345;color:white;cursor:pointer;padding:9px 12px';
  add('b', 'AnyMinus · Фраер', 'flex:1');
  const clock = add('output', '', 'font-variant-numeric:tabular-nums');
  const close = add('button', '×', btn);
  close.setAttribute('aria-label', 'Закрыть и остановить');
  const seek = add('input', '', 'width:100%;accent-color:#cca2ff');
  seek.type = 'range';
  seek.min = 0;
  seek.max = duration;
  seek.step = .005;
  seek.setAttribute('aria-label', 'Позиция');
  const play = add('button', 'Играть', btn + ';background:#e3cdff;color:#24132f');
  const violin = add('button', 'Скрипка', btn);
  const piano = add('button', 'Фортепиано', btn);
  const info = add('small', 'Включите ручную игру на скрипке.', 'width:100%;color:#d6c6eb');
  document.body.append(host);
  let ctx, tone, mix, timer, held, zero, pos = 0, vi = 0, pi = 0;
  const voices = new Set();
  function key(note, type) {
    const k = 'zsxdcvgbhnjmq2w3er5t6y'[note[2] - 55];
    const upper = k.toUpperCase(), code = (k < 'a' ? 'Digit' : 'Key') + upper;
    const keyCode = upper.charCodeAt(0);
    document.body.dispatchEvent(new KeyboardEvent(type, {bubbles:true, key:k, code, keyCode, which:keyCode}));
  }
  function bow(note) {
    if (note === held) return;
    if (held) key(held, 'keyup');
    held = note;
    if (note) key(note, 'keydown');
  }
  function toggle(button, on) {
    button.setAttribute('aria-pressed', String(on));
    button.style.opacity = on ? 1 : .55;
    return on;
  }
  let solo = toggle(violin, true), accompaniment = toggle(piano, true);
  violin.onclick = () => {
    solo = toggle(violin, !solo);
    if (!solo) bow();
  };
  piano.onclick = () => {
    accompaniment = toggle(piano, !accompaniment);
    if (mix) mix.gain.setTargetAtTime(accompaniment ? .068 : 0, ctx.currentTime, .006);
  };
  function strike([start, end, pitch, level]) {
    const t = Math.max(zero + start, ctx.currentTime), off = zero + end;
    if (off - t < .006 || !level) return;
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.setPeriodicWave(tone);
    o.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(level, t + .005);
    a.gain.exponentialRampToValueAtTime(level * Math.exp(-Math.min(10, (off - t) * 1.9)), off);
    a.gain.setTargetAtTime(0, off, .04);
    o.connect(a).connect(mix);
    voices.add(o);
    o.onended = () => { voices.delete(o); o.disconnect(); };
    o.start(t);
    o.stop(off + .18);
  }
  const stamp = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  function show() {
    seek.value = pos;
    clock.textContent = stamp(pos) + ' / ' + stamp(duration);
  }
  function pause() {
    clearInterval(timer);
    timer = 0;
    bow();
    if (mix) {
      mix.gain.setTargetAtTime(0, ctx.currentTime, .002);
      for (const o of voices) o.stop(ctx.currentTime + .01);
      voices.clear();
      mix = null;
    }
    play.textContent = 'Играть';
  }
  function tick() {
    if (!target() || document.hidden || !host.isConnected) return pause();
    pos = Math.min(duration, ctx.currentTime - zero);
    if (pos >= duration) { pause(); show(); return; }
    while (vi < v.length && v[vi][1] <= pos) vi++;
    bow(solo && vi < v.length && v[vi][0] <= pos ? v[vi] : undefined);
    while (pi < p.length && p[pi][0] <= pos + .09) strike(p[pi++]);
    show();
  }
  function begin() {
    if (pos >= duration) pos = 0;
    vi = pi = 0;
    while (pi < p.length && p[pi][1] <= pos) pi++;
    zero = ctx.currentTime - pos;
    mix = ctx.createGain();
    mix.gain.value = accompaniment ? .068 : 0;
    mix.connect(ctx.destination);
    play.textContent = 'Пауза';
    timer = setInterval(tick, 12);
    tick();
  }
  play.onclick = async () => {
    if (timer) return pause();
    if (!target()) return;
    play.disabled = true;
    try {
      ctx ??= new AudioContext();
      await ctx.resume();
      tone ??= ctx.createPeriodicWave(new Float32Array(9), Float32Array.of(0,1,.52,.32,.13,.08,.09,.05,.02));
      if (host.isConnected) begin();
    } catch {
      pause();
      info.textContent = 'Не удалось запустить звук.';
    } finally { play.disabled = false; }
  };
  seek.oninput = () => {
    const running = timer;
    pause();
    pos = seek.valueAsNumber;
    show();
    if (running && pos < duration) begin();
  };
  const hide = () => { if (document.hidden) pause(); };
  function dispose() {
    pause();
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('pagehide', dispose);
    ctx?.close();
    host.remove();
  }
  close.onclick = dispose;
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', dispose);
  show();
}

export function makeBookmark(score) {
  const body = panel.toString().replace(/\n\s*/g, '\n');
  return 'javascript:' + encodeURIComponent('void (' + body + ')("' + pack(score) + '")');
}
