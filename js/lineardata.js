// Two 16th-note games for the groove engine (beats.js); data only, the menus are in linear.js, both with a notation bar above the grid:
//  - linear fills: hands and bass drum one at a time, never two together (stickings like R L K)
//  - 16th positions: every way to play inside one beat (1, e, +, a and their combinations), the same in every beat
// On a microphone the take is graded as one stream of strokes; on an electronic kit every drum on its own.

const STEPS = 16;
export const COUNTS16 = Array.from({ length: STEPS }, (_, k) => k % 4 === 0 ? String(k / 4 + 1) : ['', 'e', '+', 'a'][k % 4]);
const ROWS = [['snare', 'סנר'], ['tom1', 'טום 1'], ['tom2', 'טום 2'], ['tom3', 'פלור'], ['kick', 'בס']];
const DRUM_OF = { '': 'snare', 1: 'tom1', 2: 'tom2', 3: 'tom3' };

// A slot token: R or L on the snare, R1 / L3 on a tom, K the bass drum, - nothing.
export function parseLinear(str) {
  const toks = str.trim().split(/\s+/);
  if (toks.length !== STEPS) throw new Error(`${toks.length} slots, not ${STEPS}: ${str}`);
  return toks.map(t => {
    if (t === '-') return null;
    if (t === 'K') return { hand: 'K', drum: 'kick' };
    const m = t.match(/^([RL])([123]?)$/); if (!m) throw new Error('bad slot ' + t);
    return { hand: m[1], drum: DRUM_OF[m[2]] };
  });
}
const rowsOf = slots => ROWS.map(([cls, name]) => ({ cls, name, on: slots.map((s, k) => s && s.drum === cls ? k : -1).filter(k => k >= 0) })).filter(r => r.on.length);

// [short name, slots, how to play it]
const LIN = [
  ['R L K בכל פעמה', 'R L K - R L K - R L K - R L K -', 'ימין, שמאל, בס, ושקט על ה-a. שלוש מכות ואז נשימה, בכל פעמה.'],
  ['R L K K', 'R L K K R L K K R L K K R L K K', 'שתי ידיים ושתי מכות בס. הרגל עושה זוג מהיר ושווה.'],
  ['R L R K', 'R L R K R L R K R L R K R L R K', 'שלוש מכות ידיים ובס על ה-a, ממש לפני הספירה הבאה.'],
  ['K L R L', 'K L R L K L R L K L R L K L R L', 'הבס פותח כל פעמה, והידיים ממשיכות: שמאל, ימין, שמאל.'],
  ['שלישיות R L K', 'R L K R L K R L K R L K R L K K', 'קבוצות של שלוש על שש-עשרה, כך שהבס נודד בתוך הפעמות. בסוף שתי מכות בס.'],
  ['זוגות ובס', 'R R L L K K R R L L K K R L K K', 'זוג בימין, זוג בשמאל, זוג בבס. בסוף קבוצה קצרה של R L K K.'],
  ['ארבע ושתיים', 'R L R L K K R L R L K K R L K K', 'ארבע מכות ידיים ושתיים בבס, ואז פעם אחת קצר: R L K K.'],
  ['סנר ופלור', 'R L K - R3 L3 K - R L K - R3 L3 K -', 'כמו R L K, אבל כל פעמה שנייה על הפלור. הגוף זז קצת ימינה בזמן.'],
  ['מטה במדרגות', 'R L K - R1 L1 K - R2 L2 K - R3 L3 K -', 'R L K בכל פעמה, ובכל פעם תוף נמוך יותר: סנר, טום 1, טום 2, פלור.'],
  ['ריצה ונחיתה', 'R L R L R L K K R1 L1 R1 L1 R3 L3 K K', 'שש מכות בסנר ושתיים בבס, ואז אותו דבר על הטומים. התרגיל הכי קשה כאן.'],
];
export const LINEAR = LIN.map(([short, str, how], i) => {
  const slots = parseLinear(str);
  return { id: 'lin' + (i + 1), n: i + 1, short, title: `פיל לינארי ${i + 1}: ${short}`, how, slots, rows: rowsOf(slots) };
});
export const LINEAR_BY_ID = Object.fromEntries(LINEAR.map(x => [x.id, x]));

const barOf = item => ({ sub: 4, slots: item.slots.map(s => s && { hand: s.hand, drums: [s.drum] }) });

export const LINEAR_GAME = {
  key: 'linear', kind: 'linear', items: LINEAR, title: '⚡ פילים לינאריים', word: 'פיל', backLabel: 'כל הפילים הלינאריים',
  steps: STEPS, START: 50, TARGET: 88, FLOOR: 40, counts: COUNTS16, sayCount: true, dyn: 'none', notation: barOf,
  intro: 'בפיל לינארי אף פעם לא מכים שני תופים ביחד: יד, יד, רגל, כל מכה לבד. K זה הבס. מתחילים לאט וסופרים "1 e + a".' +
    ' בתופים חשמליים אני בודק כל תוף לחוד, כולל הבס. על פד או כרית אני שומע את הזמן של כל המכות ביחד, אז את הבס אפשר לנגן ברגל על הרצפה.',
  menuLine: (rec, played) => rec ? (played ? `ממשיכים עם פיל לינארי ${rec.n}?` : `בוא ננסה פילים לינאריים! מתחילים מפיל ${rec.n}.`) : 'כל הפילים הלינאריים עם כוכבים! נסה להגיע לשלושה כוכבים בכולם.',
  hint: 'ספרו בקול 1 e + a. K = בס.',
  firstSay: 'קודם תקשיב, ואז תנגן איתי. יד, יד, רגל.',
  praise3: 'וואו! הידיים והרגל עובדות כמו צוות!',
  tips: {
    kit_kick: 'הבס לא נופל בזמן. תנגן רק את הבס כמה פעמים, ואז תוסיף את הידיים.',
    kit_snare: 'הסנר לא נופל בזמן. אולי הידיים ממהרות אחרי הבס? תשמור על מרווחים שווים.',
    kit_tom1: 'טום 1 לא בזמן. הסתכל עליו לפני שאתה מגיע אליו.', kit_tom2: 'טום 2 לא בזמן. הוא באמצע, בין טום 1 לפלור.',
    kit_tom3: 'הפלור מאחר. הוא הכי רחוק, אז מתחילים לזוז אליו קצת מוקדם.',
    extra: 'שמעתי מכות עודפות. בפיל לינארי אין שתי מכות ביחד: יד ורגל לא נוחתות באותו רגע.',
    unsteady: 'המרווחים בין המכות לא שווים. בדרך כלל הרגל מאחרת. תאט ותספור בקול.',
  },
  // one stream: every slot that has a stroke
  cyc: item => item.slots.map((s, k) => s && { col: k, hand: s.hand === 'K' ? 'L' : s.hand, acc: false }).filter(Boolean),
};

// ---------- 16th positions ----------
// The positions of a beat: 0 = the beat ("1"), 1 = e, 2 = +, 3 = a. Our order: one note, then pairs, threes, all four.
const POS = [[0], [2], [1], [3], [0, 2], [0, 1], [0, 3], [1, 2], [2, 3], [1, 3], [0, 1, 2], [0, 2, 3], [0, 1, 3], [1, 2, 3], [0, 1, 2, 3]];
const WORD = ['1', 'e', '+', 'a'];
const HOW = {
  1: 'מכה אחת בכל פעמה. סופרים את כל הארבע ומכים רק על המילה המודגשת.',
  2: 'שתי מכות בכל פעמה. בין המכות יש מרווח שונה, אז סופרים בקול כדי לשמור עליו.',
  3: 'שלוש מכות ושקט אחד בכל פעמה. השקט חשוב כמו המכות.',
  4: 'כל הארבע: 1 e + a. ידיים לסירוגין, מכות שוות.',
};
export const POSITIONS = POS.map((on, i) => {
  const label = WORD.map((w, k) => on.includes(k) ? w : '·').join(' ');
  const slots = Array.from({ length: STEPS }, (_, k) => on.includes(k % 4) ? { hand: k % 2 ? 'L' : 'R', drum: 'snare' } : null);
  return { id: 'pos' + (i + 1), n: i + 1, short: label, title: `תבנית ${i + 1}: ${label}`, how: HOW[on.length], slots, rows: rowsOf(slots) };
});
export const POSITION_BY_ID = Object.fromEntries(POSITIONS.map(x => [x.id, x]));

export const POSITION_GAME = {
  key: 'pos16', kind: 'pos16', items: POSITIONS, title: '🔢 שש-עשרה בפעמה', word: 'תבנית', backLabel: 'כל התבניות',
  steps: STEPS, START: 54, TARGET: 92, FLOOR: 40, counts: COUNTS16, sayCount: true, dyn: 'none', notation: barOf,
  intro: 'בכל פעמה יש ארבעה מקומות: 1, e, +, a. כאן מנגנים כל צירוף שלהם, אותו דבר בכל פעמה. הידיים לפי המקום: ימין על 1 ועל +, שמאל על e ועל a, גם כשחלק מהמקומות שקטים.',
  menuLine: (rec, played) => rec ? (played ? `ממשיכים עם תבנית ${rec.n}?` : `בוא נכיר את השש-עשרה! מתחילים מתבנית ${rec.n}.`) : 'כל התבניות עם כוכבים! נסה להגיע לשלושה כוכבים בכולן.',
  hint: 'ספרו בקול "1 e + a" כל הזמן, גם במקומות השקטים.',
  firstSay: 'קודם תקשיב ותספור, ואז תנגן.',
  praise3: 'וואו! אתה סופר שש-עשרה כמו שעון!',
  tips: {
    extra: 'שמעתי מכות במקומות שצריכים להיות שקטים. תמשיך לספור בראש, ותכה רק על המילים המודגשות.',
    unsteady: 'המרווחים זזים. תספור בקול "1 e + a" ותאט קצת.',
  },
  cyc: item => item.slots.map((s, k) => s && { col: k, hand: s.hand, acc: false }).filter(Boolean),
};

