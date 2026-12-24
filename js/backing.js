// Backing music made in the app: drums, bass and chords by style, generated note by note, so nothing needs a licence.
// Pure data and a pure "what plays in this bar" function (tested in node); the Player at the end schedules it.
// A bar has 16 steps (16th notes). Swing delays every off-beat 8th (step 2 of each beat) by `swing` steps.

// ---------- chords ----------
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// 'Am', 'F#', 'Bb7', 'Dm7', 'Gsus4'... Returns the root (MIDI, around middle C) and the chord tones.
export function parseChord(name) {
  const m = String(name).match(/^([A-G])([#b]?)(m(?!aj)|maj7|7|m7|sus4|dim)?(7)?$/); if (!m) throw new Error('bad chord ' + name);
  let pc = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); pc = (pc + 12) % 12;
  const q = (m[3] || '') + (m[4] || '');
  const minor = q.startsWith('m') && !q.startsWith('maj');
  const third = q === 'sus4' ? 5 : minor || q === 'dim' ? 3 : 4, fifth = q === 'dim' ? 6 : 7;
  const sev = q.includes('maj7') ? 11 : q.includes('7') ? 10 : null;
  const root = 55 + ((pc - 7 + 12) % 12);       // G3 .. F#4
  const tones = [0, third, fifth, ...(sev != null ? [sev] : [])];
  return { root, minor, tones, notes: tones.map(x => root + x) };
}
// bass degrees: r = root, 3 = the chord's third, 5 = fifth, 6, b7, 8 = octave
const DEG = { r: 0, 5: 7, 6: 9, b7: 10, 8: 12 };
const degree = (ch, d) => d === '3' ? ch.tones[1] : DEG[d];

// ---------- styles ----------
const S = (id, name, icon, bpm, o) => ({ id, name, icon, bpm, swing: 0, ...o });
export const STYLES = [
  S('rock', 'רוק', '🎸', [100, 70, 140], {
    drums: { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    bass: [[0, 'r', 2], [2, 'r', 2], [4, 'r', 2], [6, 'r', 2], [8, 'r', 2], [10, 'r', 2], [12, '5', 2], [14, 'r', 2]],
    chords: [[0, 6], [8, 6]], voice: 'keys', prog: ['C', 'G', 'Am', 'F'] }),
  S('pop', 'פופ', '🎤', [96, 70, 130], {
    drums: { kick: [0, 6, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    bass: [[0, 'r', 4], [6, 'r', 2], [8, '5', 4], [14, 'r', 2]],
    chords: [[0, 4], [6, 2], [8, 4], [14, 2]], voice: 'keys', prog: ['Am', 'F', 'C', 'G'] }),
  S('disco', 'דיסקו', '🪩', [116, 96, 132], {
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [0, 4, 8, 12], ride: [2, 6, 10, 14] },
    bass: [[0, 'r', 1], [2, '8', 1], [4, 'r', 1], [6, '8', 1], [8, 'r', 1], [10, '8', 1], [12, 'r', 1], [14, '8', 1]],
    chords: [[2, 1], [6, 1], [10, 1], [14, 1]], voice: 'skank', prog: ['Dm7', 'G7', 'Cmaj7', 'Am7'] }),
  S('bossa', 'בוסה נובה', '🌴', [120, 90, 140], {
    drums: { kick: [0, 3, 4, 7, 8, 11, 12, 15], stick: [0, 3, 6, 10, 13], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    bass: [[0, 'r', 3], [3, '5', 1], [4, '5', 4], [8, 'r', 3], [11, '5', 1], [12, '5', 4]],
    chords: [[0, 3], [3, 3], [6, 4], [10, 3], [13, 3]], voice: 'keys', vol: 0.6, prog: ['Am7', 'Dm7', 'G7', 'Cmaj7'] }),
  S('reggae', 'רגאיי', '🟢', [76, 60, 96], {
    drums: { kick: [8], stick: [8], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    bass: [[0, 'r', 3], [3, 'r', 1], [6, '5', 2], [10, '8', 2], [12, '5', 2]],
    chords: [[4, 1], [12, 1]], voice: 'skank', prog: ['C', 'Am', 'F', 'G'] }),
  S('funk', 'פאנק', '🕺', [98, 80, 116], {
    drums: { kick: [0, 3, 10], snare: [4, 12], ghost: [7, 9, 15], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
    bass: [[0, 'r', 2], [3, 'r', 1], [6, 'b7', 1], [8, '8', 1], [10, 'r', 2], [11, '5', 1], [14, 'b7', 1]],
    chords: [[2, 1], [7, 1], [14, 1]], voice: 'skank', prog: ['E7', 'E7', 'A7', 'E7'] }),
  S('shuffle', 'שאפל בלוז', '🎷', [88, 70, 120], { swing: 0.67,
    drums: { kick: [0, 8], snare: [4, 12], ride: [0, 2, 4, 6, 8, 10, 12, 14] },
    bass: [[0, 'r', 4], [4, '3', 4], [8, '5', 4], [12, '6', 4]],
    chords: [[0, 4], [8, 4]], voice: 'keys', prog: ['A7', 'D7', 'A7', 'E7'] }),
  S('med', 'ים תיכוני', '🪘', [100, 80, 126], {
    drums: { kick: [0, 8], stick: [2, 6, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    bass: [[0, 'r', 4], [6, 'r', 2], [8, '5', 4], [14, 'r', 2]],
    chords: [[0, 2], [2, 2], [6, 2], [8, 2], [12, 2]], voice: 'skank', prog: ['Am', 'Dm', 'E7', 'Am'] }),
];
export const STYLE_BY_ID = Object.fromEntries(STYLES.map(s => [s.id, s]));

// The part the drummer plays along with the style, as grid rows for the screen.
export function grooveRows(style) {
  const d = style.drums, rows = [];
  const hat = d.hat && d.hat.length < 16 ? d.hat : d.hat ? d.hat.filter(k => k % 2 === 0) : null;
  if (d.ride || hat) rows.push({ cls: d.ride && !d.hat ? 'ride' : 'hat', name: d.ride && !d.hat ? 'רייד' : 'היי-האט', on: d.ride && !d.hat ? d.ride : hat });
  if (d.snare || d.stick) rows.push({ cls: 'snare', name: d.snare ? 'סנר' : 'רים', on: [...new Set([...(d.snare || []), ...(d.stick || [])])].sort((a, b) => a - b) });
  if (d.kick) rows.push({ cls: 'kick', name: 'בס', on: d.kick });
  return rows;
}

// Everything that sounds in one bar: drums (unless the drummer plays them), bass and chords.
// Each event: { step, at (steps from the bar start, with swing), what: 'drum' | 'note', ... }.
export function barEvents(style, chordName, { drums = true, bass = true, chords = true } = {}) {
  const ch = parseChord(chordName), ev = [];
  const at = k => k + (style.swing && k % 4 === 2 ? style.swing : 0);
  if (drums) for (const [drum, steps] of Object.entries(style.drums)) steps.forEach(k =>
    ev.push({ step: k, at: at(k), what: 'drum', drum: drum === 'ghost' ? 'snare' : drum, vol: drum === 'ghost' ? 0.25 : drum === 'hat' || drum === 'ride' ? 0.55 : 0.8 }));
  if (bass) style.bass.forEach(([k, d, len]) => ev.push({ step: k, at: at(k), what: 'note', voice: 'bass', midi: ch.root - 24 + degree(ch, d), len, vol: 0.32 }));
  if (chords) style.chords.forEach(([k, len]) => ch.notes.forEach(n => ev.push({ step: k, at: at(k), what: 'note', voice: style.voice, midi: n, len, vol: 0.09 * (style.vol || 1) })));
  return ev.sort((a, b) => a.at - b.at);
}

// ---------- player (browser) ----------
// Plays bars from a list (each { style, chord, melody? }) through the audio engine, a little ahead of time,
// and calls onBar(i, t) when bar i is scheduled. `bars` can be a function of the bar number, for endless loops.
export class Player {
  constructor(audio, { bpm, bars, drums = true, click = false, loop = false, onBar = null, start = 0 }) {
    Object.assign(this, { audio, bpm, bars, drums, click, loop, onBar, bar: start, timer: 0, playing: false });
  }
  get barLen() { return 240 / this.bpm; }
  barAt(i) { return typeof this.bars === 'function' ? this.bars(i) : this.loop ? this.bars[i % this.bars.length] : this.bars[i]; }
  play(t0 = this.audio.now() + 0.15) {
    this.playing = true; this.t0 = t0; this.next = this.bar; this.nextT = t0;
    const tick = () => {
      while (this.playing && this.nextT < this.audio.now() + 0.4) {
        const b = this.barAt(this.next);
        if (!b) { this.playing = false; break; }
        this.scheduleBar(b, this.nextT);
        if (this.onBar) this.onBar(this.next, this.nextT);
        this.next++; this.nextT += this.barLen;
      }
      if (this.audio.scheduled.length > 600) this.audio.scheduled.splice(0, this.audio.scheduled.length - 200);
    };
    tick(); this.timer = setInterval(tick, 50);
  }
  scheduleBar(b, t) {
    const a = this.audio, step = this.barLen / 16, bus = a.musicBus();
    barEvents(b.style, b.chord, { drums: this.drums && !b.noDrums }).forEach(e => {
      const tt = t + e.at * step;
      if (e.what === 'drum') a.drum(tt, e.drum, e.vol, bus); else a.note(tt, e.midi, e.len * step * 0.95, e.voice, e.vol);
    });
    (b.melody || []).forEach(([k, midi, len]) => a.note(t + k * step, midi, len * step * 0.92, 'lead', 0.11));
    // a song's own drum part (rows of 16 steps), when the drummer listens to how it should sound
    if (b.part) { const sw = b.swing || 0; Object.entries(b.part).forEach(([drum, on]) => on.forEach(k => a.drum(t + (k + (sw && k % 4 === 2 ? sw : 0)) * step, drum, drum === 'hat' || drum === 'ride' ? 0.6 : 0.85, bus))); }
    if (this.click) for (let q = 0; q < 4; q++) a.click(t + q * 4 * step, q === 0);
  }
  stop() { this.playing = false; clearInterval(this.timer); this.audio.stopAll(); }
  // the position now: bar number and the fraction of it played (output latency included)
  pos() {
    const out = (this.audio.ctx && (this.audio.ctx.outputLatency || this.audio.ctx.baseLatency)) || 0, el = this.audio.now() - out - this.t0;
    return { bar: this.bar + Math.floor(el / this.barLen), frac: (el / this.barLen) % 1, el };
  }
}
