// Reading notation: rhythms with real note values (whole to 16th, dotted notes, triplets, rests), drawn as a
// long score of many bars that scrolls under a playhead. Pure data and SVG strings, no DOM, so it is tested in node.
//
// A bar is a string of tokens that add up to four beats:
//   w h q e s   whole, half, quarter, 8th, 16th          t   8th-note triplet (three make a beat)
//   q. e. h.    dotted                                   rq re rs rh rw   rests
// Time is counted in ticks, 12 per beat, so 16ths (3) and triplets (4) are both whole numbers.

export const TPB = 12;
const DUR = { w: 48, h: 24, q: 12, e: 6, s: 3, t: 4 };

export function parseBar(str) {
  let at = 0;
  const notes = str.trim().split(/\s+/).map(tok => {
    const m = tok.match(/^(r?)([whqest])(\.?)$/); if (!m) throw new Error('bad token ' + tok);
    const base = DUR[m[2]], dur = m[3] ? base * 1.5 : base;
    const n = { kind: m[2], rest: !!m[1], dot: !!m[3], start: at, dur };
    at += dur; return n;
  });
  if (at !== 4 * TPB) throw new Error(`bar "${str}" lasts ${at / TPB} beats, not 4`);
  // triplets must come three to a beat
  notes.filter(n => n.kind === 't').forEach(n => { if (n.start % 4) throw new Error(`triplet off the grid in "${str}"`); });
  return notes;
}

// what is said at a tick inside a bar: the beat number, or e / + / a, or the triplet syllables
export function countAt(tick) {
  const b = Math.floor(tick / TPB) + 1, r = tick % TPB;
  return { 0: String(b), 3: 'e', 6: '+', 9: 'a', 4: 'ו', 8: 'ה' }[r] ?? '';
}

// Sticking for reading on the snare: the right hand on the beat; with 16ths in the bar every 16th alternates,
// with 8ths every 8th, triplets go R L R.
export function stickBar(notes) {
  const has16 = notes.some(n => !n.rest && n.start % 6 === 3) || notes.some(n => n.kind === 's');
  notes.forEach(n => {
    if (n.rest) return;
    const r = n.start % TPB;
    if (r === 4) n.hand = 'L'; else if (r === 8) n.hand = 'R';
    else if (has16) n.hand = (n.start / 3) % 2 ? 'L' : 'R';
    else n.hand = (n.start / 6) % 2 ? 'L' : 'R';
  });
  return notes;
}

export const parseScore = bars => bars.map(b => stickBar(parseBar(b)));

// ---------- drawing ----------
const TOP = 52, GAP = 8, SN = TOP + GAP * 1.5, STEM = 26;
const BEATW = 74, PAD = 16, HEAD = 70;           // px per beat, space after a bar line, clef and time signature
const r1 = x => Math.round(x * 10) / 10;
export const barW = () => 4 * BEATW + PAD * 2;
// x of a moment in the score, in beats from the start
export function xAt(beat, nBars) {
  const bar = Math.min(Math.max(0, Math.floor(beat / 4)), Math.max(0, nBars - 1)), inBar = beat - bar * 4;
  return HEAD + bar * barW() + PAD + inBar * BEATW;
}

function restSVG(n, x) {
  const L = i => TOP + i * GAP;
  switch (n.kind) {
    case 'w': return `<rect class="ink" x="${x - 6}" y="${L(1)}" width="12" height="4.5"/>`;
    case 'h': return `<rect class="ink" x="${x - 6}" y="${L(2) - 4.5}" width="12" height="4.5"/>`;
    case 'q': return `<path class="rq" d="M${x - 2} ${L(0) + 2} l5 6 l-5 5 l5 6 q-6 -2 -4 5"/>`;
    case 's': return `<path class="ink" d="M${x - 3} ${L(1) + 2} q4 3 7 -1 l-7 18 M${x - 5} ${L(1) + 8} q4 3 7 -1" stroke-width="1.6" fill="none"/>`;
    default: return `<path class="ink" d="M${x - 2} ${L(1) + 4} q4 3 7 -1 l-5 12" stroke-width="1.6" fill="none"/>`;
  }
}

// bars: parsed bars (parseScore). Returns the svg and, for every note, its x and its time in beats.
export function scoreSVG(bars, { count = true, sticking = true } = {}) {
  const nB = bars.length, W = HEAD + nB * barW() + 8, parts = [], marks = [];
  for (let i = 0; i < 5; i++) parts.push(`<line class="sl" x1="4" x2="${W - 4}" y1="${TOP + i * GAP}" y2="${TOP + i * GAP}"/>`);
  parts.push(`<rect class="ink" x="12" y="${TOP + GAP}" width="3.2" height="${GAP * 2}"/><rect class="ink" x="19" y="${TOP + GAP}" width="3.2" height="${GAP * 2}"/>`);
  parts.push(`<text class="ts" x="44" y="${TOP + GAP * 1.82}">4</text><text class="ts" x="44" y="${TOP + GAP * 3.82}">4</text>`);
  bars.forEach((notes, b) => {
    const x0 = HEAD + b * barW();
    const xe = x0 + barW();
    parts.push(b === nB - 1 ? `<rect class="ink" x="${xe - 6}" y="${TOP}" width="1.4" height="${GAP * 4}"/><rect class="ink" x="${xe - 3}" y="${TOP}" width="4" height="${GAP * 4}"/>`
      : `<rect class="ink" x="${xe - 1}" y="${TOP}" width="1.2" height="${GAP * 4}"/>`);
    parts.push(`<text class="bnum" x="${x0 + 4}" y="${TOP - 40}">${b + 1}</text>`);
    const stems = [];
    notes.forEach((n, i) => {
      const beat = b * 4 + n.start / TPB, x = r1(n.kind === 'w' && n.rest ? x0 + barW() / 2 : xAt(beat, nB));
      const g = [];
      if (n.rest) { g.push(restSVG(n, x)); stems.push(null); }
      else {
        const open = n.kind === 'w' || n.kind === 'h';
        g.push(`<ellipse class="hd${open ? ' open' : ''}" cx="${x}" cy="${SN}" rx="5.4" ry="4" transform="rotate(-20 ${x} ${SN})"/>`);
        if (n.kind !== 'w') { const sx = r1(x + 4.8); g.push(`<line class="stem" x1="${sx}" x2="${sx}" y1="${SN - 1}" y2="${SN - STEM}"/>`); stems.push({ x: sx, n }); }
        else stems.push(null);
        if (sticking) g.push(`<text class="stk ${n.hand}" x="${x}" y="${TOP + GAP * 4 + 20}">${n.hand}</text>`);
      }
      if (n.dot) g.push(`<circle class="ink" cx="${r1(x + 10)}" cy="${n.rest ? TOP + GAP * 1.5 : SN - 2}" r="1.8"/>`);
      if (count) g.push(`<text class="cnt${n.start % TPB === 0 ? ' beat' : ''}${n.rest ? ' rest' : ''}" x="${x}" y="${TOP - 25}">${countAt(n.start)}</text>`);
      parts.push(`<g class="sn${n.rest ? ' r' : ''}" data-i="${marks.length}">${g.join('')}</g>`);
      marks.push({ bar: b, i, x, beat, rest: n.rest, hand: n.hand, kind: n.kind });
    });
    // beams: 8ths, 16ths and triplets inside one beat; a lone one gets a flag
    for (let beat = 0; beat < 4; beat++) {
      const grp = notes.map((n, i) => ({ n, st: stems[i] })).filter(o => o.st && ['e', 's', 't'].includes(o.n.kind) && Math.floor(o.n.start / TPB) === beat);
      if (!grp.length) continue;
      const top = SN - STEM;
      if (grp.length === 1) { const { st, n } = grp[0]; parts.push(flagSVG(st.x, top, n.kind === 's' ? 2 : 1)); continue; }
      const a = grp[0].st.x, z = grp[grp.length - 1].st.x;
      parts.push(`<rect class="ink" x="${a - 0.6}" y="${top}" width="${r1(z - a + 1.2)}" height="3.6"/>`);
      // second beam between neighbouring 16ths, a short stub for a 16th next to a dotted 8th
      for (let k = 0; k < grp.length; k++) {
        if (grp[k].n.kind !== 's') continue;
        let e = k; while (grp[e + 1] && grp[e + 1].n.kind === 's') e++;
        const a2 = grp[k].st.x, z2 = grp[e].st.x;
        if (e > k) parts.push(`<rect class="ink" x="${a2 - 0.6}" y="${top + 6}" width="${r1(z2 - a2 + 1.2)}" height="3.6"/>`);
        else { const left = k === grp.length - 1; parts.push(`<rect class="ink" x="${r1(left ? a2 - 8 : a2 - 0.6)}" y="${top + 6}" width="8.6" height="3.6"/>`); }
        k = e;
      }
      if (grp[0].n.kind === 't') parts.push(`<text class="tup" x="${r1((a + z) / 2)}" y="${top - 4}">3</text>`);
    }
  });
  const svg = `<svg class="scr" dir="ltr" width="${W}" height="${TOP + GAP * 4 + 30}" viewBox="0 0 ${W} ${TOP + GAP * 4 + 30}" role="img" aria-label="תווים">${parts.join('')}<rect class="phead" id="phead" x="-10" y="${TOP - 38}" width="3" height="${GAP * 4 + 52}" rx="1.5"/></svg>`;
  return { svg, width: W, marks };
}
function flagSVG(x, top, n) {
  const f = dy => `<path class="ink" d="M${x} ${top + dy} q7 5 5 14" stroke-width="2" fill="none"/>`;
  return f(0) + (n > 1 ? f(6) : '');
}

// A take of a whole score, in the shape grader.buildRound makes, so the Grader can judge it.
// Only timing is judged: one microphone can't compare the loudness of a reading exercise.
export function scoreRound(bars, bpm, t0, countIn = 4) {
  const beat = 60 / bpm, clicks = [], notes = [];
  for (let b = -countIn; b < bars.length * 4; b++) clicks.push({ t: t0 + b * beat, strong: ((b % 4) + 4) % 4 === 0, countIn: b < 0, n: b < 0 ? -b : 0 });
  let mi = 0;
  bars.forEach((ns, b) => ns.forEach(n => {
    if (!n.rest) notes.push({ k: notes.length, mi, t: t0 + (b * 4 + n.start / TPB) * beat, hand: n.hand, acc: false, pos: notes.length, match: null });
    mi++;
  }));
  const ticks = bars.flat().filter(n => !n.rest).map(n => n.start % TPB);
  const fine = ticks.some(t => t % 6 === 3) ? 4 : ticks.some(t => t % 4 === 0 && t % 12) ? 3 : ticks.some(t => t === 6) ? 2 : 1;
  return { notes, clicks, iv: beat / fine, beat, t0, end: t0 + bars.length * 4 * beat, cycleLen: notes.length, cyc: notes.map(n => ({ hand: n.hand, acc: false })), dynMode: 'none' };
}
