// One bar of drum notation as SVG: staff, percussion clef, 4/4, notes with stems and beams, accents,
// and under every note its sticking (R / L) and its count ("1 e + a"). Read left to right, so it is always LTR.
// Hands play the snare (3rd space). A slot may also carry hi-hat (x above the staff) and bass drum (1st space),
// stacked on one stem, so the same drawing works for grooves.
import { parsePattern } from './curriculum.js';

const TOP = 20, GAP = 8;                      // staff lines at y = 20, 28, 36, 44, 52
const Y = { hat: TOP - GAP / 2, snare: TOP + GAP * 1.5, ohat: TOP - GAP / 2, crash: TOP - GAP, tom: TOP + GAP / 2, tom1: TOP + GAP / 2, tom2: TOP + GAP, tom3: TOP + GAP * 2.5, kick: TOP + GAP * 3.5, ride: TOP, pedal: TOP + GAP * 4.5 };
const BEAT = 80, LEFT = 58, RIGHT = 16, STEM = 26;

// what is said on each note of a beat, by notes per beat
export const COUNT_WORDS = { 1: [''], 2: ['', '+'], 3: ['', 'ו', 'ה'], 4: ['', 'e', '+', 'a'], 6: ['', 'e', '+', 'ו', 'e', 'ה'] };
export function countOf(k, sub) { const w = (COUNT_WORDS[sub] || COUNT_WORDS[4])[k % sub]; return w === '' ? String(Math.floor(k / sub) + 1) : w; }

// a hand skill's bar: every slot is one snare stroke with its hand and accent
export function skillBar(skill) {
  const cyc = parsePattern(skill.pattern), n = 4 * skill.sub;
  return { sub: skill.sub, slots: Array.from({ length: n }, (_, k) => { const c = cyc[k % cyc.length]; return c.rest ? null : { hand: c.hand, acc: c.acc, graceN: c.graceN, grace: c.grace, drums: ['snare'] }; }) };
}

// One bar of notation from a game's grid rows: every step that plays becomes a note with all its drums on one stem.
// hand(k, drums) names the sticking under the note (R, L, K or nothing); noSticking hides that line.
export function rowsNotation(item, { steps = 8, hand = null, noSticking = false } = {}) {
  return { sub: steps / 4, noSticking, slots: Array.from({ length: steps }, (_, k) => {
    const drums = item.rows.filter(r => r.on.includes(k)).map(r => (r.open && r.open.includes(k) ? 'ohat' : r.cls));
    return drums.length ? { hand: hand ? hand(k, drums) : null, drums } : null;
  }) };
}

const r1 = x => Math.round(x * 10) / 10;

// bar: { sub, slots: [{ hand?, acc?, drums: ['snare' | 'hat' | 'kick' | 'tom'] } | null] }
export function notationSVG(bar, { showCount = true, showSticking = true, repeat = true } = {}) {
  if (bar.noSticking) showSticking = false;
  const { sub, slots } = bar, n = slots.length, sp = BEAT / sub;
  const W = LEFT + 4 * BEAT + RIGHT, x0 = LEFT + sp / 2 - 6;
  const xOf = k => r1(x0 + k * sp);
  const parts = [];
  // staff
  for (let i = 0; i < 5; i++) parts.push(`<line class="sl" x1="4" x2="${W - 4}" y1="${TOP + i * GAP}" y2="${TOP + i * GAP}"/>`);
  // percussion clef and 4/4
  parts.push(`<rect class="ink" x="12" y="${TOP + GAP}" width="3.2" height="${GAP * 2}"/><rect class="ink" x="19" y="${TOP + GAP}" width="3.2" height="${GAP * 2}"/>`);
  parts.push(`<text class="ts" x="38" y="${TOP + GAP * 1.82}">4</text><text class="ts" x="38" y="${TOP + GAP * 3.82}">4</text>`);
  // closing bar: it loops, so a repeat sign
  const xe = W - 6;
  if (repeat) {
    parts.push(`<circle class="ink" cx="${xe - 13}" cy="${TOP + GAP * 1.5}" r="2"/><circle class="ink" cx="${xe - 13}" cy="${TOP + GAP * 2.5}" r="2"/>`);
    parts.push(`<rect class="ink" x="${xe - 8}" y="${TOP}" width="1.4" height="${GAP * 4}"/><rect class="ink" x="${xe - 4}" y="${TOP}" width="4" height="${GAP * 4}"/>`);
  } else parts.push(`<rect class="ink" x="${xe - 2}" y="${TOP}" width="1.4" height="${GAP * 4}"/>`); // a plain bar line: the song goes on

  const stems = [];
  slots.forEach((s, k) => {
    const x = xOf(k), g = [];
    if (!s || !s.drums || !s.drums.length) {
      // rest: an 8th or 16th rest in the middle of the staff
      g.push(`<path class="ink" d="M${x - 2} ${TOP + 12} q4 3 7 -1 l-5 12" stroke-width="1.6" fill="none"/>`);
      stems.push(null);
    } else {
      const ys = s.drums.map(d => Y[d] ?? Y.snare), top = Math.min(...ys) - STEM;
      s.drums.forEach(d => {
        const y = Y[d] ?? Y.snare;
        if (d === 'hat' || d === 'ohat' || d === 'crash' || d === 'ride' || d === 'pedal') g.push(`<path class="hd x" d="M${x - 4} ${y - 4} l8 8 M${x + 4} ${y - 4} l-8 8"/>`);
        if (d === 'ohat') g.push(`<circle class="hd open" cx="${x}" cy="${y - 11}" r="3" fill="none"/>`);
        if (d === 'crash') g.push(`<line class="ink" x1="${x - 7}" x2="${x + 7}" y1="${y}" y2="${y}" stroke-width="1.2"/>`);
        else g.push(`<ellipse class="hd" cx="${x}" cy="${y}" rx="5.2" ry="3.9" transform="rotate(-20 ${x} ${y})"/>`);
      });
      // ledger line for a hi-hat above the staff is not needed (it sits in the space above the top line)
      const sx = r1(x + 4.6);
      g.push(`<line class="stem" x1="${sx}" x2="${sx}" y1="${Math.max(...ys) - 1}" y2="${top}"/>`);
      if (s.acc) g.push(`<path class="accm" d="M${x - 5} ${top - 11} L${x + 5} ${top - 8} L${x - 5} ${top - 5}"/>`);
      if (s.graceN) g.push(graceSVG(x, s.graceN));
      stems.push({ x: sx, top });
    }
    if (showSticking && s && s.hand) g.push(`<text class="stk ${s.hand}" x="${x}" y="${TOP + GAP * 4 + 20}">${s.hand}</text>`);
    if (showSticking && s && s.graceN) g.push(`<text class="gstk ${s.grace}" x="${r1(x - 9)}" y="${TOP + GAP * 4 + 15}">${s.grace.repeat(s.graceN)}</text>`);
    if (showCount) g.push(`<text class="cnt${k % sub === 0 ? ' beat' : ''}" x="${x}" y="${TOP + GAP * 4 + (showSticking ? 37 : 20)}">${countOf(k, sub)}</text>`);
    parts.push(`<g class="nt ${s && s.hand ? s.hand : ''}${s && s.acc ? ' acc' : ''}" data-k="${k}">${g.join('')}</g>`);
  });
  // beams: one per beat for 8ths, two for 16ths; a quarter note has none
  if (sub >= 2) for (let b = 0; b < 4; b++) {
    const grp = stems.slice(b * sub, b * sub + sub).filter(Boolean);
    if (grp.length < 2) { grp.forEach(st => parts.push(flag(st, sub))); continue; }
    const top = Math.min(...grp.map(st => st.top)), a = grp[0].x, z = grp[grp.length - 1].x;
    grp.forEach(st => parts.push(`<line class="stem" x1="${st.x}" x2="${st.x}" y1="${st.top}" y2="${top}"/>`));
    parts.push(`<rect class="ink" x="${a - 0.6}" y="${top}" width="${r1(z - a + 1.2)}" height="3.6"/>`);
    if (sub >= 4) parts.push(`<rect class="ink" x="${a - 0.6}" y="${top + 6}" width="${r1(z - a + 1.2)}" height="3.6"/>`);
  }
  // triplets and sextuplets: a small 3 or 6 over each beat
  if (sub === 3 || sub === 6) for (let b = 0; b < 4; b++) {
    const grp = stems.slice(b * sub, b * sub + sub).filter(Boolean); if (!grp.length) continue;
    const top = Math.min(...grp.map(st => st.top)), mid = r1((grp[0].x + grp[grp.length - 1].x) / 2);
    parts.push(`<text class="tup" x="${mid}" y="${top - 5}">${sub}</text>`);
  }
  const h0 = -20, h1 = TOP + GAP * 4 + (showSticking && showCount ? 44 : 28);
  return `<svg class="ntn" dir="ltr" viewBox="0 ${h0} ${W} ${h1 - h0}" role="img" aria-label="תווים של תיבה אחת">${parts.join('')}</svg>`;
}
// grace notes (a flam has one, a drag two): small notes just before the main one, a slash through a single one
function graceSVG(x, n) {
  const y = Y.snare, xs = n === 1 ? [x - 10] : [x - 15, x - 9], top = y - 17, out = [];
  xs.forEach(gx => {
    out.push(`<ellipse class="hd gr" cx="${r1(gx)}" cy="${y}" rx="3.2" ry="2.4" transform="rotate(-20 ${r1(gx)} ${y})"/>`);
    out.push(`<line class="stem gr" x1="${r1(gx + 2.8)}" x2="${r1(gx + 2.8)}" y1="${y - 1}" y2="${top}"/>`);
  });
  if (n === 1) out.push(`<line class="stem gr" x1="${r1(x - 13)}" x2="${r1(x - 3)}" y1="${y - 6}" y2="${top + 2}"/>`, `<path class="ink" d="M${r1(xs[0] + 2.8)} ${top} q5 3 3 9" stroke-width="1.2" fill="none"/>`);
  else out.push(`<rect class="ink" x="${r1(xs[0] + 2.4)}" y="${top}" width="${r1(xs[1] - xs[0] + 0.8)}" height="2"/>`, `<rect class="ink" x="${r1(xs[0] + 2.4)}" y="${top + 4}" width="${r1(xs[1] - xs[0] + 0.8)}" height="2"/>`);
  return out.join('');
}
function flag(st, sub) {
  const f = (dy) => `<path class="ink" d="M${st.x} ${st.top + dy} q7 5 5 14" stroke-width="2" fill="none"/>`;
  return f(0) + (sub >= 4 ? f(6) : '');
}

// lights the note being played now (k = note index from the start of the round)
export function markNote(root, k) {
  if (!root) return;
  const nts = root.querySelectorAll('.nt'); if (!nts.length) return;
  nts.forEach(e => e.classList.remove('on'));
  if (k == null || k < 0) return;
  const el = nts[k % nts.length]; if (el) el.classList.add('on');
}

// One bar of a song chart as notation: its drum rows over 16 steps, written in quarters, 8ths or 16ths,
// whichever is the plainest that holds every note. A bar with no drums comes out as rests.
export function songBarNotation(rows) {
  const on = Object.values(rows).flat();
  const sub = on.every(k => k % 4 === 0) ? 1 : on.every(k => k % 2 === 0) ? 2 : 4, step = 4 / sub;
  const order = ['crash', 'ride', 'hat', 'snare', 'tom1', 'tom2', 'tom3', 'kick'];
  return { sub, noSticking: true, slots: Array.from({ length: 4 * sub }, (_, j) => {
    const drums = order.filter(d => rows[d] && rows[d].includes(j * step));
    return drums.length ? { drums } : null;
  }) };
}
