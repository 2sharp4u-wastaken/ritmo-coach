// One bar of drum notation as SVG: staff, percussion clef, 4/4, notes with stems and beams, accents,
// and under every note its sticking (R / L) and its count ("1 e + a"). Read left to right, so it is always LTR.
// Hands play the snare (3rd space). A slot may also carry hi-hat (x above the staff) and bass drum (1st space),
// stacked on one stem, so the same drawing works for grooves.
import { parsePattern } from './curriculum.js';

const TOP = 20, GAP = 8;                      // staff lines at y = 20, 28, 36, 44, 52
const Y = { hat: TOP - GAP / 2, snare: TOP + GAP * 1.5, tom: TOP + GAP / 2, kick: TOP + GAP * 3.5 };
const BEAT = 80, LEFT = 58, RIGHT = 16, STEM = 26;

// what is said on each note of a beat, by notes per beat
export const COUNT_WORDS = { 1: [''], 2: ['', '+'], 3: ['', 'ו', 'ה'], 4: ['', 'e', '+', 'a'] };
export function countOf(k, sub) { const w = (COUNT_WORDS[sub] || COUNT_WORDS[4])[k % sub]; return w === '' ? String(Math.floor(k / sub) + 1) : w; }

// a hand skill's bar: every slot is one snare stroke with its hand and accent
export function skillBar(skill) {
  const cyc = parsePattern(skill.pattern), n = 4 * skill.sub;
  return { sub: skill.sub, slots: Array.from({ length: n }, (_, k) => { const c = cyc[k % cyc.length]; return { hand: c.hand, acc: c.acc, drums: ['snare'] }; }) };
}

const r1 = x => Math.round(x * 10) / 10;

// bar: { sub, slots: [{ hand?, acc?, drums: ['snare' | 'hat' | 'kick' | 'tom'] } | null] }
export function notationSVG(bar, { showCount = true, showSticking = true } = {}) {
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
  parts.push(`<circle class="ink" cx="${xe - 13}" cy="${TOP + GAP * 1.5}" r="2"/><circle class="ink" cx="${xe - 13}" cy="${TOP + GAP * 2.5}" r="2"/>`);
  parts.push(`<rect class="ink" x="${xe - 8}" y="${TOP}" width="1.4" height="${GAP * 4}"/><rect class="ink" x="${xe - 4}" y="${TOP}" width="4" height="${GAP * 4}"/>`);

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
        if (d === 'hat') g.push(`<path class="hd x" d="M${x - 4} ${y - 4} l8 8 M${x + 4} ${y - 4} l-8 8"/>`);
        else g.push(`<ellipse class="hd" cx="${x}" cy="${y}" rx="5.2" ry="3.9" transform="rotate(-20 ${x} ${y})"/>`);
      });
      // ledger line for a hi-hat above the staff is not needed (it sits in the space above the top line)
      const sx = r1(x + 4.6);
      g.push(`<line class="stem" x1="${sx}" x2="${sx}" y1="${Math.max(...ys) - 1}" y2="${top}"/>`);
      if (s.acc) g.push(`<path class="accm" d="M${x - 5} ${top - 11} L${x + 5} ${top - 8} L${x - 5} ${top - 5}"/>`);
      stems.push({ x: sx, top });
    }
    if (showSticking && s && s.hand) g.push(`<text class="stk ${s.hand}" x="${x}" y="${TOP + GAP * 4 + 20}">${s.hand}</text>`);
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
  const h0 = -20, h1 = TOP + GAP * 4 + (showSticking && showCount ? 44 : 28);
  return `<svg class="ntn" dir="ltr" viewBox="0 ${h0} ${W} ${h1 - h0}" role="img" aria-label="תווים של תיבה אחת">${parts.join('')}</svg>`;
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
