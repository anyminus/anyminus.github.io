// Standard MIDI Files, formats 0 and 1 with ticks per quarter note.
export const MAX_MIDI_BYTES = 2 * 1024 * 1024;

export function parseMidi(arrayBuffer) {
  const invalid = () => { throw new Error('Файл MIDI повреждён или обрезан.'); };
  if (arrayBuffer.byteLength > MAX_MIDI_BYTES) throw new Error('Выберите MIDI размером до 2 МБ.');
  const bytes = new Uint8Array(arrayBuffer);
  let pos = 0, limit = bytes.length;
  function take(length) {
    if (pos + length > limit) invalid();
    pos += length;
    return pos - length;
  }
  const byte = () => bytes[take(1)];
  const short = () => byte() * 256 + byte();
  const long = () => short() * 65536 + short();
  function variable() {
    let value = 0;
    for (let i = 0; i < 4; i++) {
      const b = byte();
      value = value * 128 + (b & 127);
      if (b < 128) return value;
    }
    invalid();
  }

  if (long() !== 0x4d546864) throw new Error('Выберите файл MIDI (.mid или .midi).');
  const headerLength = long();
  if (headerLength < 6) invalid();
  const format = short(), count = short(), division = short();
  if (format > 1 || division & 0x8000) throw new Error('Нужен MIDI типа 0 или 1 с делением по долям.');
  if (!division || !count || (!format && count !== 1)) invalid();
  take(headerLength - 6);

  const tempos = [{tick: 0, us: 500000}], parts = [];
  const decoder = new TextDecoder();
  let noteCount = 0;
  for (let track = 1; track <= count; track++) {
    while (long() !== 0x4d54726b) take(long()); // Skip unknown chunks.
    const length = long();
    if (pos + length > limit) invalid();
    limit = pos + length;
    let tick = 0, status = 0, title = '';
    const channels = new Map(), active = new Map(), programs = new Uint8Array(16);
    while (pos < limit) {
      tick += variable();
      if (bytes[pos] >= 128) status = byte();
      if (!status) invalid();
      if (status >= 0xf0) {
        if (![0xff, 0xf0, 0xf7].includes(status)) invalid();
        const type = status === 0xff ? byte() : -1;
        status = 0;
        const size = variable();
        if (type === 0x51) {
          if (size !== 3) invalid();
          const us = byte() * 65536 + short();
          if (!us) invalid();
          tempos.push({tick, us});
        } else {
          const start = take(size);
          if (type === 0x2f) break;
          if (type === 3) title = decoder.decode(bytes.subarray(start, Math.min(start + 160, pos)))
            .replace(/[\x00-\x1f\x7f]/g, '').trim();
        }
        continue;
      }

      const channel = status & 15, kind = status >> 4;
      const key = byte(), value = kind === 12 || kind === 13 ? 0 : byte();
      if (key > 127 || value > 127) invalid();
      if (channel === 9) continue; // General MIDI percussion
      if (kind === 12) programs[channel] = key;
      const id = channel * 128 + key;
      if (kind === 9 && value) {
        if (++noteCount > 50000) throw new Error('Слишком много нот. Выберите фрагмент до 50 000 нот.');
        if (!channels.has(channel)) channels.set(channel, {violin: programs[channel] === 40, notes: []});
        const note = {start: tick, duration: 0, midi: key, velocity: value / 127};
        channels.get(channel).notes.push(note);
        if (!active.has(id)) active.set(id, {queue: [], head: 0});
        active.get(id).queue.push(note);
      } else if ((kind === 8 || kind === 9) && active.has(id)) {
        const pending = active.get(id);
        const note = pending.queue[pending.head++];
        note.duration = tick - note.start;
        if (pending.head === pending.queue.length) active.delete(id);
      }
    }
    for (const [channel, part] of channels) {
      const label = title || (part.violin ? 'Скрипка' : 'Дорожка ' + track);
      const name = channels.size > 1 ? label + ' · канал ' + (channel + 1) : label;
      const notes = part.notes.filter(n => n.duration > 0);
      if (notes.length) parts.push({name, notes});
    }
    pos = limit;
    limit = bytes.length;
  }
  if (!parts.length) throw new Error('В MIDI нет мелодических нот с длительностью.');

  // A tempo change can land inside a note. Convert both endpoints independently.
  tempos.sort((a, b) => a.tick - b.tick);
  let previous = tempos[0], seconds = 0;
  for (const tempo of tempos) {
    seconds += (tempo.tick - previous.tick) * previous.us / (division * 1e6);
    tempo.seconds = seconds;
    previous = tempo;
  }
  function time(tick) {
    let lo = 0, hi = tempos.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (tempos[mid].tick <= tick) lo = mid;
      else hi = mid;
    }
    const t = tempos[lo];
    return t.seconds + (tick - t.tick) * t.us / (division * 1e6);
  }
  for (const part of parts) {
    for (const n of part.notes) {
      const end = time(n.start + n.duration);
      if (end > 21600) throw new Error('Выберите фрагмент MIDI короче шести часов.');
      n.start = time(n.start);
      n.duration = end - n.start;
    }
  }
  return parts;
}
