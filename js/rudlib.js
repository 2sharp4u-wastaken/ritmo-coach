// The rudiment library: standard drum rudiments written out for Ritmo, one bar each, with tempo tiers.
// Pure data and logic, no browser, so it is tested in node. The screens are in rudiments.js.
//
// A rudiment's cycle is a list of slots, one per note value (sub = slots per beat), separated by spaces:
//   R / L   a stroke with that hand          >R   an accented stroke
//   lR      a flam (one grace note, l, just before R)
//   llR     a drag (two grace notes before R)
//   -       a rest
// The cycle repeats to fill one 4/4 bar.

export const CATS = [
  { id: 'roll',   name: 'גלגולים',  icon: '🌀' },
  { id: 'diddle', name: 'פרדידלים', icon: '🔁' },
  { id: 'accent', name: 'אקצנטים',  icon: '💥' },
  { id: 'flam',   name: 'פלאמים',   icon: '🪶' },
  { id: 'drag',   name: 'דראגים',   icon: '🐾' },
];

// Three tempo tiers per rudiment, named after Ritmo's belt colors (index into BELTS in curriculum.js).
export const TIERS = [
  { name: 'פס צהוב', belt: 1 },
  { name: 'פס ירוק', belt: 3 },
  { name: 'פס שחור', belt: 5 },
];

const R = (id, cat, name, sub, cycle, tiers, how) => ({ id, cat, name, title: name, sub, cycle, tiers, how });

export const RUDIMENTS = [
  R('single', 'roll', 'סינגל סטרוק', 4, 'R L R L', [60, 76, 92],
    'ימין ושמאל לסירוגין, כל המכות באותה עוצמה. זה הבסיס של כל הגלגולים.'),
  R('double', 'roll', 'דאבל סטרוק', 4, 'R R L L', [50, 64, 80],
    'שתי מכות בכל יד. המכה השנייה צריכה להישמע חזק כמו הראשונה, לא כמו הד שלה.'),
  R('triple', 'roll', 'טריפל סטרוק', 3, 'R R R L L L', [48, 62, 76],
    'שלוש מכות בכל יד, שלישייה על כל פעמה. סופרים "1 ו ה" ומחליפים יד על כל ספירה.'),
  R('five', 'roll', 'גלגול 5 מכות', 4, 'R R L L >R - - - L L R R >L - - -', [50, 64, 80],
    'שני זוגות ואז מכה חזקה אחת שסוגרת. אחרי המנוחה מתחילים ביד השנייה.'),
  R('seven', 'roll', 'גלגול 7 מכות', 4, 'R R L L R R >L - L L R R L L >R -', [48, 62, 76],
    'שלושה זוגות ומכה חזקה בסוף. הזוגות שווים, והמכה האחרונה בולטת.'),
  R('nine', 'roll', 'גלגול 9 מכות', 4, 'R R L L R R L L >R - - - - - - -', [46, 60, 74],
    'ארבעה זוגות ומכה חזקה ב-3. אחר כך נחים עד סוף התיבה וסופרים בשקט.'),

  R('para', 'diddle', 'פרדידל', 4, 'R L R R L R L L', [50, 66, 84],
    'פָּ-רָה-דִי-דֶל: שתי מכות לחוד ואז זוג. אחרי הזוג היד השנייה מתחילה.'),
  R('paraAcc', 'diddle', 'פרדידל עם אקצנט', 4, '>R L R R >L R L L', [48, 62, 78],
    'אותו פרדידל, והמכה הראשונה בכל חצי חזקה. רק המקל שלה עולה גבוה.'),
  R('inverted', 'diddle', 'פרדידל הפוך', 4, 'R L L R L R R L', [46, 60, 74],
    'הזוג באמצע במקום בסוף: ימין, שמאל-שמאל, ימין. לאט בהתחלה, זה מבלבל את הידיים.'),
  R('paraPara', 'diddle', 'פרה-פרדידל', 4, 'R L R L R R L L', [48, 62, 78],
    'ארבע מכות לסירוגין ואז שני זוגות. כל התבנית מתחילה תמיד בימין.'),
  R('dblPara', 'diddle', 'פרדידל כפול', 3, 'R L R L R R L R L R L L', [48, 62, 76],
    'ארבע מכות לחוד ואז זוג, בשלישיות. כל חצי מתחיל ביד אחרת.'),
  R('tripPara', 'diddle', 'פרדידל משולש', 4, 'R L R L R L R R L R L R L R L L', [46, 60, 74],
    'שש מכות לחוד ואז זוג. חצי תיבה מימין, חצי משמאל.'),
  R('paraDiddle', 'diddle', 'פרדידל-דידל', 3, 'R L R R L L', [48, 62, 78],
    'שתי מכות לחוד ואז שני זוגות, בשלישיות. מתחילים תמיד בימין.'),

  R('acc1', 'accent', 'אקצנט על 1', 4, '>R L R L', [56, 72, 88],
    'ארבע מכות לסירוגין, והראשונה בכל פעמה חזקה. השאר נמוך ורך.'),
  R('accE', 'accent', 'אקצנט על e', 4, 'R >L R L', [52, 68, 84],
    'האקצנט עובר למכה השנייה בפעמה. שמאל עולה גבוה, השאר נשאר נמוך.'),
  R('accAnd', 'accent', 'אקצנט על +', 4, 'R L >R L', [52, 68, 84],
    'האקצנט באמצע הפעמה, על ה-+. ספרו בקול "1 e + a" והדגישו את ה-+.'),
  R('accA', 'accent', 'אקצנט על a', 4, 'R L R >L', [50, 64, 80],
    'האקצנט על המכה האחרונה בפעמה, ממש לפני הספירה הבאה. זה הכי קשה מהארבעה.'),
  R('acc3', 'accent', 'אקצנטים בשלוש', 4, '>R L R >L R L >R L R >L R L >R L R L', [48, 62, 78],
    'אקצנט כל שלוש מכות, כך שהוא נודד בתוך הפעמות. בסוף התיבה ארבע מכות ומתחילים מחדש.'),

  R('flam', 'flam', 'פלאם', 2, 'lR rL', [56, 72, 88],
    'מכה קטנה ונמוכה ממש לפני המכה הגדולה, כמעט ביחד. נשמע כמו "פְּלָם" אחד, לא שתי מכות.'),
  R('flamTap', 'flam', 'פלאם טאפ', 4, 'lR R rL L', [44, 58, 72],
    'פלאם ואחריו מכה רכה באותה יד. היד שעשתה את המכה הרכה מכינה את הפלאם הבא.'),
  R('flamAcc', 'flam', 'פלאם אקצנט', 3, 'lR L R rL R L', [44, 58, 72],
    'פלאם ושתי מכות רגילות, בשלישיות. כל שלישייה מתחילה ביד אחרת.'),
  R('flamPara', 'flam', 'פלאם פרדידל', 4, 'lR L R R rL R L L', [42, 56, 70],
    'פרדידל שהמכה הראשונה שלו היא פלאם. אם קשה, תתרגלו קודם פרדידל רגיל.'),
  R('swiss', 'flam', 'שלישייה שווייצרית', 3, 'lR R L lR R L', [44, 58, 72],
    'פלאם בימין, עוד ימין, ושמאל. אותה תבנית שוב ושוב, תמיד מימין.'),

  R('drag', 'drag', 'דראג', 2, 'llR rrL', [52, 66, 82],
    'שתי מכות קטנות קופצות ואז מכה רגילה ביד השנייה. הקטנות נמוכות וצמודות למכה.'),
  R('dragTap', 'drag', 'דראג טאפ', 2, 'llR L rrL R', [50, 64, 80],
    'דראג ואחריו מכה אחת ביד השנייה. כל חצי מתחיל ביד אחרת.'),
  R('dragSingles', 'drag', 'דראג עם סינגלים', 4, 'llR L R L rrL R L R', [42, 56, 70],
    'דראג ואחריו שלוש מכות לסירוגין. בכל פעמה הדראג עובר ליד השנייה.'),
];
export const RUD_BY_ID = Object.fromEntries(RUDIMENTS.map(r => [r.id, r]));

// grace notes land this much before the main stroke; a microphone hears the first one,
// so the expected time of a flam or a drag moves earlier by the same amount
export const GRACE_LEAD = { 1: 0.025, 2: 0.045 };

export function parseSlot(tok) {
  if (tok === '-') return null;
  const acc = tok.startsWith('>'), t = acc ? tok.slice(1) : tok;
  const m = t.match(/^([lr]*)([RL])$/); if (!m) throw new Error('bad slot ' + tok);
  return { hand: m[2], acc, grace: m[1] ? m[1].toUpperCase()[0] : null, graceN: m[1].length };
}
export const parseCycle = s => s.trim().split(/\s+/).map(parseSlot);
export const hasGrace = r => parseCycle(r.cycle).some(s => s && s.graceN);

// one bar of the rudiment for the notation drawing
export function rudBar(r) {
  const cyc = parseCycle(r.cycle), n = 4 * r.sub;
  return { sub: r.sub, slots: Array.from({ length: n }, (_, k) => { const s = cyc[k % cyc.length]; return s && { ...s, drums: ['snare'] }; }) };
}
// compact sticking for lists: "R L R R  L R L L", grace notes in lowercase
export function stickText(r) {
  const cyc = parseCycle(r.cycle);
  return cyc.map((s, k) => (k && k % r.sub === 0 ? ' ' : '') + (s ? (s.acc ? '>' : '') + (s.grace ? s.grace.toLowerCase().repeat(s.graceN) : '') + s.hand : '·')).join(' ').replace(/ {3}/g, '  ');
}

// A take: `bars` bars after a count-in. Same shape as grader.buildRound, so the Grader and the Highway use it.
// Each note keeps its bar and its slot in the take (k), for the rep counter and the notation highlight.
export function rudRound(r, bpm, bars, t0, countIn = 4) {
  const beat = 60 / bpm, iv = beat / r.sub, bar = rudBar(r), n = bar.slots.length;
  const cyc = bar.slots.filter(Boolean).map(s => ({ hand: s.hand, acc: s.acc }));
  const clicks = [], notes = [];
  for (let b = -countIn; b < bars * 4; b++) clicks.push({ t: t0 + b * beat, strong: ((b % 4) + 4) % 4 === 0, countIn: b < 0, n: b < 0 ? -b : 0 });
  for (let b = 0; b < bars; b++) {
    let pos = 0;
    bar.slots.forEach((s, k) => {
      if (!s) return;
      const t = t0 + (b * n + k) * iv - (GRACE_LEAD[s.graceN] || 0);
      notes.push({ k: b * n + k, slot: k, bar: b, t, hand: s.hand, acc: s.acc, grace: s.graceN, pos: pos++, match: null });
    });
  }
  return { notes, clicks, iv, beat, t0, end: t0 + bars * n * iv, cycleLen: cyc.length, cyc, bars, slotsPerBar: n };
}

// bars where every note was played on time (perfect or good)
export function cleanReps(round) {
  let c = 0;
  for (let b = 0; b < round.bars; b++) {
    const ns = round.notes.filter(x => x.bar === b);
    if (ns.length && ns.every(x => x.match && (x.match.j === 'perfect' || x.match.j === 'good'))) c++;
  }
  return c;
}

// ---------- progress ----------
export const blankState = () => ({ bpm: null, best: 0, tier: 0, plays: 0, learned: false, lastTs: 0 });
export const isLearned = st => !!st && (st.learned || st.tier >= 1);
// a tier opens once the one before it is passed
export const tierOpen = (st, i) => i === 0 || (st && st.tier >= i);
export const startBpm = (r, st) => (st && st.bpm) || Math.max(40, r.tiers[Math.min(st ? st.tier : 0, 2)] - 10);

export const PASS_SCORE = 80;
// What a take earns: the highest tier whose tempo it reached with a passing take (only the next tier up can be won).
export function tierEarned(r, st, bpm, m, passed) {
  if (!passed) return st.tier;
  let t = st.tier;
  while (t < 3 && bpm >= r.tiers[t]) t++;
  return Math.min(t, st.tier + 1);
}

export function filterRuds(list, { cat = 'all', learned = 'all' } = {}, stateOf = () => null) {
  return list.filter(r => (cat === 'all' || r.cat === cat) &&
    (learned === 'all' || (learned === 'yes') === isLearned(stateOf(r.id))));
}
