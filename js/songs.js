// Songs for play-along: the chart format, the song list and the bar-by-bar drum part. Pure data, tested in node.
// Only songs old enough to be in the public domain (with the melody played by the app's own synth) and
// original songs written for Ritmo. No covers of real songs.
//
// A chart: { id, title, credit, style (backing.js), bpm, level, sections: [{ name, bars, chords, groove, fill, crash, melody }] }
//   chords  one chord per bar, cycled through the section
//   groove  a GROOVES name: the drummer's part in every bar of the section, or 'custom' with the part itself in `part`
//   part    with groove 'custom': { hat: [steps 0-15], snare: [...], kick: [...], ... } written in the song builder
//   fill    a FILLS name: replaces the groove in the section's last bar
//   crash   the section's first bar starts on a crash (with the bass drum) instead of the hi-hat
//   melody  one string per bar, notes as Name+Octave:length in 16ths ("E4:4 G4:2 r:2"), lasting 16 in all

const R = s => [...s].map((c, k) => (c === 'x' ? k : -1)).filter(k => k >= 0);
// rows of a drum part over 16 steps
const P = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, R(v)]));
export const GROOVES = {
  quarters: P({ hat: 'x---x---x---x---', snare: '----x-------x---', kick: 'x-------x-------' }),
  beat8:    P({ hat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-------' }),
  beat8b:   P({ hat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-x-----' }),
  chorus:   P({ ride: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-----x-x-x-----' }),
  disco:    P({ hat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x---x---x---x---' }),
  shuffle:  P({ ride: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-------' }),
  bossa:    P({ hat: 'x-x-x-x-x-x-x-x-', snare: 'x--x--x---x--x--', kick: 'x-------x-------' }),
  reggae:   P({ hat: 'x-x-x-x-x-x-x-x-', snare: '--------x-------', kick: '--------x-------' }),
  intro:    P({ hat: 'x-x-x-x-x-x-x-x-', kick: 'x-------x-------' }),
  rest:     {}, // the drums are silent (keeps a chart in step with a recording)
};
export const FILLS = {
  end2:   P({ hat: 'x-x-x-x-x-x-----', snare: '----x-------x-x-', kick: 'x-------x-------' }),
  snare4: P({ hat: 'x-x-x-x---------', snare: '----x---x-x-x-x-', kick: 'x-------x-------' }),
  toms:   P({ hat: 'x-x-x-x---------', snare: '----x---x-x-----', tom1: '------------x---', tom3: '--------------x-', kick: 'x-------x-------' }),
  roll16: P({ hat: 'x-x-x-x-x-x-----', snare: '----x-------xxxx', kick: 'x-------x-------' }),
  stop:   P({ crash: 'x---------------', kick: 'x---------------' }),
};
export const ROW_NAMES = { crash: 'קראש', ride: 'רייד', hat: 'היי-האט', snare: 'סנר', tom1: 'טום 1', tom3: 'פלור', kick: 'בס' };
export const ROW_ORDER = ['crash', 'ride', 'hat', 'snare', 'tom1', 'tom3', 'kick'];

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parseMelodyBar(str) {
  let at = 0;
  const out = [];
  for (const tok of str.trim().split(/\s+/)) {
    const m = tok.match(/^(r|([A-G])([#b]?)(\d)):(\d+)$/); if (!m) throw new Error('bad melody note ' + tok);
    const len = +m[5];
    if (m[1] !== 'r') out.push([at, 12 * (+m[4] + 1) + NOTE[m[2]] + (m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0), len]);
    at += len;
  }
  if (at !== 16) throw new Error(`melody bar "${str}" lasts ${at} 16ths, not 16`);
  return out;
}

const sec = (name, bars, chords, groove, more = {}) => ({ name, bars, chords, groove, ...more });
export const SONGS = [
  { id: 'twinkle', title: 'כוכב קטן', credit: 'מנגינת עם צרפתית מהמאה ה-18, נחלת הכלל', style: 'pop', bpm: 84, level: 1,
    sections: [
      sec('פתיחה', 2, ['C', 'G'], 'intro'),
      sec('בית', 4, ['C', 'F', 'C', 'G'], 'quarters', { crash: true, fill: 'end2',
        melody: ['C4:4 C4:4 G4:4 G4:4', 'A4:4 A4:4 G4:8', 'F4:4 F4:4 E4:4 E4:4', 'D4:4 D4:4 C4:8'] }),
      sec('אמצע', 4, ['C', 'G', 'C', 'G'], 'quarters', { fill: 'end2',
        melody: ['G4:4 G4:4 F4:4 F4:4', 'E4:4 E4:4 D4:8', 'G4:4 G4:4 F4:4 F4:4', 'E4:4 E4:4 D4:8'] }),
      sec('בית', 4, ['C', 'F', 'C', 'G'], 'quarters', { crash: true, fill: 'stop',
        melody: ['C4:4 C4:4 G4:4 G4:4', 'A4:4 A4:4 G4:8', 'F4:4 F4:4 E4:4 E4:4', 'D4:4 D4:4 C4:8'] }),
    ] },
  { id: 'jacques', title: "פרר ז'אק", credit: 'שיר עם צרפתי, נחלת הכלל', style: 'rock', bpm: 92, level: 1,
    sections: [
      sec('פתיחה', 2, ['C', 'C'], 'intro'),
      sec('שורה 1', 4, ['C', 'C', 'C', 'C'], 'beat8', { crash: true, fill: 'end2',
        melody: ['C4:4 D4:4 E4:4 C4:4', 'C4:4 D4:4 E4:4 C4:4', 'E4:4 F4:4 G4:8', 'E4:4 F4:4 G4:8'] }),
      sec('שורה 2', 4, ['C', 'C', 'C', 'G'], 'beat8', { crash: true, fill: 'snare4',
        melody: ['G4:2 A4:2 G4:2 F4:2 E4:4 C4:4', 'G4:2 A4:2 G4:2 F4:2 E4:4 C4:4', 'C4:4 G3:4 C4:8', 'C4:4 G3:4 C4:8'] }),
      sec('סיום', 2, ['C', 'C'], 'beat8', { crash: true, fill: 'stop', melody: ['C4:4 G3:4 C4:8', 'r:16'] }),
    ] },
  { id: 'ode', title: 'אודה לשמחה', credit: 'לודוויג ואן בטהובן, 1824, נחלת הכלל', style: 'pop', bpm: 92, level: 2,
    sections: [
      sec('פתיחה', 2, ['C', 'G'], 'intro', { fill: 'end2' }),
      sec('בית', 8, ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'C'], 'beat8', { crash: true, fill: 'end2',
        melody: ['E4:4 E4:4 F4:4 G4:4', 'G4:4 F4:4 E4:4 D4:4', 'C4:4 C4:4 D4:4 E4:4', 'E4:6 D4:2 D4:8',
          'E4:4 E4:4 F4:4 G4:4', 'G4:4 F4:4 E4:4 D4:4', 'C4:4 C4:4 D4:4 E4:4', 'D4:6 C4:2 C4:8'] }),
      sec('אמצע', 4, ['G', 'C', 'G', 'G'], 'beat8b', { fill: 'toms',
        melody: ['D4:4 D4:4 E4:4 C4:4', 'D4:4 E4:2 F4:2 E4:4 C4:4', 'D4:4 E4:2 F4:2 E4:4 D4:4', 'C4:4 D4:4 G3:8'] }),
      sec('סיום', 4, ['C', 'G', 'C', 'C'], 'chorus', { crash: true, fill: 'stop',
        melody: ['E4:4 E4:4 F4:4 G4:4', 'G4:4 F4:4 E4:4 D4:4', 'C4:4 C4:4 D4:4 E4:4', 'D4:6 C4:2 C4:8'] }),
    ] },
  { id: 'saints', title: 'כשהקדושים צועדים', credit: 'שיר עם אמריקאי, נחלת הכלל', style: 'shuffle', bpm: 96, level: 2,
    sections: [
      sec('פתיחה', 2, ['C', 'G7'], 'intro', { fill: 'end2' }),
      sec('בית', 8, ['C', 'C', 'C', 'C', 'C', 'C', 'C', 'G7'], 'shuffle', { crash: true, fill: 'end2',
        melody: ['r:4 C4:4 E4:4 F4:4', 'G4:16', 'r:4 C4:4 E4:4 F4:4', 'G4:16', 'r:4 C4:4 E4:4 F4:4', 'G4:8 E4:8', 'C4:8 E4:8', 'D4:16'] }),
      sec('סוף', 8, ['C', 'C7', 'F', 'F', 'C', 'G7', 'G7', 'C'], 'shuffle', { crash: true, fill: 'stop',
        melody: ['r:4 E4:4 E4:4 D4:4', 'C4:12 C4:4', 'E4:8 G4:8', 'G4:4 F4:12', 'r:4 E4:4 F4:4 G4:4', 'E4:8 C4:8', 'D4:16', 'C4:16'] }),
    ] },
  { id: 'yard', title: 'רוק בחצר', credit: 'שיר מקורי של ריתמו', style: 'rock', bpm: 100, level: 2,
    sections: [
      sec('פתיחה', 4, ['Am', 'F', 'C', 'G'], 'intro', { fill: 'snare4' }),
      sec('בית', 8, ['Am', 'F', 'C', 'G'], 'beat8', { crash: true, fill: 'end2' }),
      sec('פזמון', 8, ['F', 'G', 'C', 'Am'], 'chorus', { crash: true, fill: 'toms' }),
      sec('בית', 8, ['Am', 'F', 'C', 'G'], 'beat8b', { crash: true, fill: 'roll16' }),
      sec('סיום', 4, ['F', 'G', 'C', 'C'], 'chorus', { crash: true, fill: 'stop' }),
    ] },
  { id: 'living', title: 'דיסקו בסלון', credit: 'שיר מקורי של ריתמו', style: 'disco', bpm: 112, level: 3,
    sections: [
      sec('פתיחה', 4, ['Dm7', 'G7', 'Cmaj7', 'Am7'], 'disco', { fill: 'end2' }),
      sec('בית', 8, ['Dm7', 'G7', 'Cmaj7', 'Am7'], 'disco', { crash: true, fill: 'snare4' }),
      sec('פזמון', 8, ['F', 'G', 'Em', 'Am'], 'disco', { crash: true, fill: 'roll16' }),
      sec('סיום', 4, ['Dm7', 'G7', 'Cmaj7', 'Cmaj7'], 'disco', { crash: true, fill: 'stop' }),
    ] },
  { id: 'beach', title: 'בוסה על החוף', credit: 'שיר מקורי של ריתמו', style: 'bossa', bpm: 104, level: 3,
    sections: [
      sec('פתיחה', 4, ['Am7', 'Dm7', 'G7', 'Cmaj7'], 'intro'),
      sec('בית', 8, ['Am7', 'Dm7', 'G7', 'Cmaj7'], 'bossa', { fill: 'end2' }),
      sec('אמצע', 8, ['Fmaj7', 'E7', 'Am7', 'Am7'], 'bossa', { fill: 'toms' }),
      sec('סיום', 4, ['Am7', 'Dm7', 'G7', 'Cmaj7'], 'bossa', { fill: 'stop' }),
    ] },
  { id: 'hood', title: 'רגאיי בשכונה', credit: 'שיר מקורי של ריתמו', style: 'reggae', bpm: 76, level: 3,
    sections: [
      sec('פתיחה', 4, ['C', 'Am', 'F', 'G'], 'intro', { fill: 'end2' }),
      sec('בית', 8, ['C', 'Am', 'F', 'G'], 'reggae', { fill: 'snare4' }),
      sec('פזמון', 8, ['F', 'G', 'C', 'Am'], 'reggae', { crash: true, fill: 'toms' }),
      sec('סיום', 4, ['C', 'Am', 'F', 'C'], 'reggae', { fill: 'stop' }),
    ] },
];
export const SONG_BY_ID = Object.fromEntries(SONGS.map(s => [s.id, s]));

// What is wrong with a written song, in words for the editor (empty when it can be played).
export function validateSong(s) {
  const errs = [];
  if (!s || typeof s !== 'object') return ['זה לא שיר'];
  if (!String(s.title || '').trim()) errs.push('חסר שם לשיר');
  if (!(s.bpm >= 40 && s.bpm <= 220)) errs.push('מהירות בין 40 ל-220');
  if (!Array.isArray(s.sections) || !s.sections.length) return [...errs, 'צריך לפחות חלק אחד'];
  s.sections.forEach((x, i) => {
    const n = x.name || `חלק ${i + 1}`;
    if (!(x.bars >= 1 && x.bars <= 32)) errs.push(`${n}: בין 1 ל-32 תיבות`);
    if (x.groove === 'custom') { if (!validPart(x.part)) errs.push(`${n}: המקצב שכתבתם לא תקין`); }
    else if (!GROOVES[x.groove]) errs.push(`${n}: לא נבחר מקצב`);
    if (x.fill && !FILLS[x.fill]) errs.push(`${n}: פיל לא מוכר`);
    if (!Array.isArray(x.chords) || !x.chords.length) errs.push(`${n}: חסרים אקורדים`);
    else x.chords.forEach(c => { if (!CHORD_RE.test(c)) errs.push(`${n}: האקורד ${c} לא מוכר`); });
    if (x.melody && (!Array.isArray(x.melody) || x.melody.length !== x.bars)) errs.push(`${n}: מנגינה לא באורך החלק`);
  });
  return errs;
}
const CHORD_RE = /^[A-G][#b]?(m(?!aj)|maj7|7|m7|sus4|dim)?7?$/;
// a drum part written by hand: known drums only, each a list of steps 0 to 15
export const PART_DRUMS = ['crash', 'ride', 'hat', 'snare', 'tom1', 'tom3', 'kick'];
export function validPart(part) {
  return !!part && typeof part === 'object' && !Array.isArray(part) &&
    Object.entries(part).every(([k, v]) => PART_DRUMS.includes(k) && Array.isArray(v) && v.every(x => Number.isInteger(x) && x >= 0 && x < 16));
}

// The song bar by bar: section, chord, the drummer's part (rows), melody, and whether it is a fill or a new section.
export function songBars(song) {
  const out = [];
  song.sections.forEach((s, si) => {
    for (let b = 0; b < s.bars; b++) {
      const fill = s.fill && b === s.bars - 1, src = fill ? FILLS[s.fill] : s.groove === 'custom' ? s.part : GROOVES[s.groove];
      if (!src) throw new Error(`${song.id}: no ${fill ? 'fill ' + s.fill : 'groove ' + s.groove}`);
      const rows = Object.fromEntries(Object.entries(src).map(([k, v]) => [k, [...v]]));
      if (s.crash && b === 0) { // a crash on 1 opens the section
        rows.crash = [...new Set([0, ...(rows.crash || [])])];
        ['hat', 'ride'].forEach(k => { if (rows[k]) rows[k] = rows[k].filter(x => x !== 0); });
        rows.kick = [...new Set([0, ...(rows.kick || [])])].sort((a, c) => a - c);
      }
      out.push({ section: si, name: s.name, first: b === 0, fill, chord: s.chords[b % s.chords.length], rows,
        melody: s.melody ? parseMelodyBar(s.melody[b]) : null });
    }
  });
  return out;
}
export const rowList = rows => ROW_ORDER.filter(k => rows[k] && rows[k].length).map(k => ({ cls: k, name: ROW_NAMES[k], on: rows[k] }));

// A graded take of bars [from, to): one stream of strokes for a microphone (every step where any drum plays),
// and each drum's own notes for an electronic kit. Swing moves the off-beat 8ths like the backing does.
export function songRound(bars, bpm, t0, { from = 0, to = bars.length, swing = 0, countIn = 4 } = {}) {
  const beat = 60 / bpm, step = beat / 4, clicks = [], notes = [], parts = {};
  for (let b = -countIn; b < (to - from) * 4; b++) clicks.push({ t: t0 + b * beat, strong: ((b % 4) + 4) % 4 === 0, countIn: b < 0, n: b < 0 ? -b : 0 });
  const at = k => k + (swing && k % 4 === 2 ? swing : 0);
  for (let i = from; i < to; i++) {
    const rows = bars[i].rows, bt = t0 + (i - from) * 16 * step;
    const steps = [...new Set(Object.values(rows).flat())].sort((a, c) => a - c);
    steps.forEach(k => notes.push({ k: notes.length, bar: i, col: k, t: bt + at(k) * step, hand: k % 2 ? 'L' : 'R', acc: false, pos: notes.length, match: null }));
    Object.entries(rows).forEach(([cls, on]) => on.forEach(k => (parts[cls] = parts[cls] || []).push({ bar: i, col: k, t: bt + at(k) * step, hand: cls === 'kick' ? 'L' : 'R', acc: false, row: cls, match: null })));
  }
  Object.values(parts).forEach(ns => ns.forEach((n, j) => { n.k = j; n.pos = j; }));
  return { notes, parts, clicks, iv: step * 2, beat, t0, end: t0 + (to - from) * 16 * step, cycleLen: notes.length, cyc: notes.map(n => ({ hand: n.hand, acc: false })), dynMode: 'none' };
}

// Where a chart stands at `el` seconds after its first beat: bar index and how far into it (0..1).
// Before the first beat it rests on bar 0; after the last bar it rests at the end.
export function chartPos(el, bpm, nBars) {
  if (!(nBars > 0)) return { bar: 0, frac: 0, before: true, done: false };
  if (el < 0) return { bar: 0, frac: 0, before: true, done: false };
  const barLen = 240 / bpm, b = el / barLen;
  if (b >= nBars) return { bar: nBars - 1, frac: 1, before: false, done: true };
  return { bar: Math.floor(b), frac: b % 1, before: false, done: false };
}

// Levels of one song: written songs whose titles end in "- שלב N" (or "- Level N"), or that share a `group` field,
// show as one entry with a level switch. Anything else is its own group of one.
const LEVEL_RE = /^(.*?)\s*[-–]\s*(?:שלב|level)\s*(\d+)\s*$/i;
export function songFamily(s) {
  const m = String(s.title || '').match(LEVEL_RE);
  const name = s.group ? String(s.group) : m ? m[1].trim() : String(s.title || '');
  const step = m ? +m[2] : (+s.step || +s.level || 1);
  return { key: s.group || m ? 'g:' + name : 'id:' + s.id, name, step };
}
export function groupSongs(list) {
  const out = [], by = {};
  list.forEach(s => { const f = songFamily(s); if (!by[f.key]) out.push(by[f.key] = { key: f.key, name: f.name, songs: [] }); by[f.key].songs.push({ song: s, step: f.step }); });
  out.forEach(g => { g.songs.sort((a, b) => a.step - b.step); g.steps = g.songs.map(x => x.step); g.songs = g.songs.map(x => x.song); });
  return out;
}

// ---------- lining a chart up with a recording ----------
// Onset strength of a mono recording: rises in loudness, one value per `hop` seconds.
export function onsetEnvelope(samples, rate, hop = 0.01) {
  const n = Math.max(1, Math.round(rate * hop)), frames = Math.floor(samples.length / n), env = new Float32Array(frames), energy = new Float32Array(frames);
  let prev = 0;
  for (let i = 0; i < frames; i++) {
    let e = 0, last = 0;
    // a first difference favours drums' attacks over sustained bass and pads
    for (let j = i * n, end = j + n; j < end; j++) { const d = samples[j] - last; last = samples[j]; e += d * d; }
    // a rise in amplitude (not in decibels), so loud kicks and snares outweigh soft hi-hat 8ths
    const a = Math.sqrt(e / n); energy[i] = e;
    env[i] = i ? Math.max(0, a - prev) : 0; prev = a;
  }
  return { env, energy, hop: n / rate };
}
// The tempo (searched within ±3% of the chart's) and the time of the chart's first bar in the recording:
// the beat grid that best lands on the attacks, snapped to the first attack the drums could start on.
export function findSync({ env, energy, hop }, bpm) {
  if (!env.length) return null;
  let best = { score: -1, bpm, phase: 0 };
  const lastT = env.length * hop;
  for (let b = bpm * 0.97; b <= bpm * 1.03 + 1e-9; b += bpm * 0.0005) {
    const beat = 60 / b;
    for (let ph = 0; ph < beat; ph += hop) {
      let s = 0, c = 0;
      for (let t = ph; t < lastT; t += beat) { const i = Math.round(t / hop); s += env[i] + 0.5 * ((env[i - 1] || 0) + (env[i + 1] || 0)); c++; }
      if (c && s / c > best.score) best = { score: s / c, bpm: b, phase: ph };
    }
  }
  // refine: the strongest attack near each grid beat, then a straight line through them (beat length and phase)
  let beat = 60 / best.bpm, phase = best.phase;
  for (let pass = 0; pass < 2; pass++) {
    const pts = [], w = Math.max(1, Math.round(beat / 8 / hop));
    let peakMax = 0; for (const v of env) peakMax = Math.max(peakMax, v);
    for (let k = 0; phase + k * beat < lastT; k++) {
      const c = Math.round((phase + k * beat) / hop); let bi = -1, bv = 0;
      for (let i = Math.max(1, c - w); i <= Math.min(env.length - 2, c + w); i++) if (env[i] > bv) { bv = env[i]; bi = i; }
      if (bi >= 0 && bv > peakMax * 0.25) {
        // centre of the peak from its neighbours (sub-frame)
        const a = env[bi - 1], b = env[bi], d = env[bi + 1], den = a - 2 * b + d, off = den ? 0.5 * (a - d) / den : 0;
        pts.push([k, (bi + Math.max(-0.5, Math.min(0.5, off))) * hop]);
      }
    }
    if (pts.length < 8) break;
    const m = pts.length, sk = pts.reduce((x, q) => x + q[0], 0), st = pts.reduce((x, q) => x + q[1], 0);
    const skk = pts.reduce((x, q) => x + q[0] * q[0], 0), skt = pts.reduce((x, q) => x + q[0] * q[1], 0);
    const nb = (m * skt - sk * st) / (m * skk - sk * sk), np = (st - nb * sk) / m;
    if (!(nb > 0) || Math.abs(nb - beat) > beat * 0.03) break;
    beat = nb; phase = ((np % beat) + beat) % beat;
  }
  best = { ...best, bpm: 60 / beat, phase };
  // the first strong attack: louder than a fifth of the song's loud parts
  const sorted = Array.from(energy).sort((a, c) => a - c), loud = sorted[Math.floor(sorted.length * 0.9)] || 0;
  let first = energy.findIndex(e => e > loud * 0.2); if (first < 0) first = 0;
  const t0 = first * hop;
  let off = best.phase + Math.round((t0 - best.phase) / beat) * beat; if (off < -0.05) off += beat;
  return { bpm: Math.round(best.bpm * 100) / 100, offset: Math.max(0, Math.round(off * 100) / 100), firstSound: Math.round(t0 * 100) / 100 };
}

// The song's tempo from its recording alone, 60 to 180: the beat length at which the attacks repeat best,
// leaning towards the middle of that range so a song isn't read at double or half speed.
export function estimateTempo({ env, hop }, lo = 60, hi = 180) {
  const n = env.length; if (n < 50) return null;
  let mean = 0; for (const v of env) mean += v; mean /= n;
  const e = Float32Array.from(env, v => v - mean);
  const score = bpm => {
    const lag = 60 / bpm / hop, l0 = Math.floor(lag), fr = lag - l0; let s = 0;
    for (let i = 0; i + l0 + 1 < n; i++) s += e[i] * (e[i + l0] * (1 - fr) + e[i + l0 + 1] * fr);
    return s;
  };
  let best = -Infinity, bestBpm = null;
  for (let bpm = lo; bpm <= hi; bpm += 0.5) {
    // a beat also repeats every two beats: count that too, so the half-beat (8th note) loses to the real beat
    const s = score(bpm) + 0.5 * score(bpm / 2), w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 105) / 1.1, 2));
    if (s * w > best) { best = s * w; bestBpm = bpm; }
  }
  return bestBpm;
}
// Tapped part starts (bar numbers) to sections: whole bars from bar 0 to the end, none longer than 32 bars.
export function marksToSections(marks, totalBars) {
  const cuts = [...new Set(marks.map(Math.round))].filter(b => b > 0 && b < totalBars).sort((a, b) => a - b);
  const edges = [0, ...cuts, totalBars], out = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    let from = edges[i]; const to = edges[i + 1];
    while (to - from > 32) { out.push({ from, bars: 32, part: i }); from += 32; }
    if (to > from) out.push({ from, bars: to - from, part: i });
  }
  return out;
}
