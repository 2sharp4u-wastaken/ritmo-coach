// Reading games: random bars to read at sight, in five reading belts. Pure (tested in node), with a seeded random.
import { parseBar, TPB } from './score.js';

export const READ_BELTS = [
  { id: 'r1', name: 'רבעים וחצאים', color: '#FF8A2A', bpm: 64,
    cells: { 1: ['q', 'q', 'q', 'rq'], 2: ['h', 'rh'], 4: ['w'] } },
  { id: 'r2', name: 'שמיניות', color: '#FFC433', bpm: 62,
    cells: { 1: ['q', 'e e', 'e e', 're e', 'rq'], 2: ['h'] } },
  { id: 'r3', name: 'שש-עשרה', color: '#2DBE7E', bpm: 56,
    cells: { 1: ['q', 'e e', 's s s s', 's s e', 'e s s', 're e'] } },
  { id: 'r4', name: 'מנוקדים', color: '#3B8BF6', bpm: 58,
    cells: { 1: ['q', 'e e', 's s e', 'e s s', 'e. s'], 2: ['q. e', 'h'] } },
  { id: 'r5', name: 'טריולות', color: '#B266F0', bpm: 58,
    cells: { 1: ['q', 'e e', 't t t', 't t t', 's s s s'], 2: ['h'] } },
];
export const READ_BELT_BY_ID = Object.fromEntries(READ_BELTS.map(b => [b.id, b]));

// a small seeded random (mulberry32), so tests can repeat a bar
export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];

// One bar: cells of one, two or four beats. Long cells start on beat 1 or 3, the bar starts with a note,
// and there are at least three notes (a whole note alone is allowed at the first belt).
export function genBar(belt, r = rng()) {
  for (let tries = 0; tries < 50; tries++) {
    const toks = []; let beat = 0;
    while (beat < 4) {
      const sizes = Object.keys(belt.cells).map(Number).filter(n => beat + n <= 4 && (n === 1 || beat % 2 === 0) && (n < 4 || beat === 0));
      const n = sizes.length > 1 && r() < 0.3 ? pick(r, sizes.filter(x => x > 1)) || 1 : 1;
      let cell = pick(r, belt.cells[n] || belt.cells[1]);
      if (beat === 0 && cell.startsWith('r')) cell = belt.cells[n].find(c => !c.startsWith('r')) || 'q';
      toks.push(cell); beat += n;
    }
    const bar = toks.join(' '), notes = parseBar(bar).filter(x => !x.rest).length;
    if (notes >= 3 || (bar === 'w' && belt.id === 'r1')) return bar;
  }
  return 'q q q q';
}
export const genBars = (belt, n, r = rng()) => Array.from({ length: n }, () => genBar(belt, r));

// A belt test: four new bars in one take. Passed with a score of 80 and no bar mostly missed.
export const TEST_BARS = 4, PRACTICE_BARS = 2, BELT_PASS = 80;
export function beltPassed(m, round) {
  if (m.score < BELT_PASS) return false;
  const byBar = {};
  round.notes.forEach(n => { const b = Math.floor((n.t - round.t0) / (4 * round.beat) + 1e-6); (byBar[b] = byBar[b] || []).push(n); });
  return Object.values(byBar).every(ns => ns.filter(n => n.match).length / ns.length >= 0.6);
}
export const beltOpen = (i, earned) => i === 0 || !!earned(READ_BELTS[i - 1].id);
export { TPB };
