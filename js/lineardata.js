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


// ---------- 16th-note grooves ----------
// First the hands play 16ths on the hi-hat (the snare takes 2 and 4), then the bass drum plays 16th-note spots.
const X = s => [...s].map((c, k) => (c === 'x' ? k : -1)).filter(k => k >= 0);
const G16 = [
  ['היי-האט בשש-עשרה', 'xxxx-xxxxxxx-xxx', '----x-------x---', 'x-------x-------', 'שתי הידיים על ההיי-האט, ימין-שמאל, ארבע בכל טיק. ב-2 וב-4 יד ימין קופצת לסנר.'],
  ['ועוד בס על 3+', 'xxxx-xxxxxxx-xxx', '----x-------x---', 'x-------x-x-----', 'אותן שש-עשרה בהיי-האט, והבס מוסיף מכה על ה-+ אחרי 3.'],
  ['בס על 1 ועל a', 'xxxx-xxxxxxx-xxx', '----x-------x---', 'x--x----x-------', 'הבס על 1 ועל ה-a שאחריו, ממש לפני ה-2.'],
  ['בס על 2a', 'xxxx-xxxxxxx-xxx', '----x-------x---', 'x------xx-------', 'הבס על 1, ואז על ה-a לפני 3 ועל 3. שתי מכות צמודות.'],
  ['שמיניות ובס על a', 'x-x-x-x-x-x-x-x-', '----x-------x---', 'x--x----x--x----', 'עכשיו ההיי-האט בשמיניות, והבס עובד בשש-עשרה: 1, a, 3, a.'],
  ['בס על 1 e', 'x-x-x-x-x-x-x-x-', '----x-------x---', 'xx------xx------', 'שתי מכות בס מהירות על 1 e ועל 3 e. רגל קלה וקופצת.'],
  ['בס על + a', 'x-x-x-x-x-x-x-x-', '----x-------x---', 'x-----x-x--x----', 'הבס על 1, על ה-+ אחרי 2, על 3 ועל ה-a אחריו.'],
  ['בס מתגלגל', 'x-x-x-x-x-x-x-x-', '----x-------x---', 'x-xx----x-xx----', 'הבס על 1, + ו-a, ושוב על 3, + ו-a. כמו גלגל.'],
  ['הכל ביחד', 'xxxx-xxxxxxx-xxx', '----x-------x---', 'x--x--x-x--x----', 'שש-עשרה בהיי-האט ובס שמנגן 1, a, + ו-3, a. האתגר הכי גדול כאן.'],
  ['סנר רפאים', 'x-x-x-x-x-x-x-x-', '----x--x-x--x---', 'x-------x-x-----', 'שתי מכות סנר קטנות ושקטות בין 2 ל-4, על ה-a ועל ה-e. אחרות חזקות, הן רכות.'],
];
export const GROOVES16 = G16.map(([short, hat, snare, kick, how], i) => {
  const rows = [{ cls: 'hat', name: 'היי-האט', on: X(hat) }, { cls: 'snare', name: 'סנר', on: X(snare) }, { cls: 'kick', name: 'בס', on: X(kick) }];
  const slots = Array.from({ length: STEPS }, (_, k) => {
    const d = rows.filter(r => r.on.includes(k)); if (!d.length) return null;
    return { hand: d.some(r => r.cls !== 'kick') ? (k % 2 ? 'L' : 'R') : 'K', drum: d.find(r => r.cls !== 'kick')?.cls || 'kick', drums: d.map(r => r.cls) };
  });
  return { id: 'g16_' + (i + 1), n: i + 1, short, title: `מקצב שש-עשרה ${i + 1}: ${short}`, how, rows, slots };
});
export const GROOVE16_BY_ID = Object.fromEntries(GROOVES16.map(x => [x.id, x]));
export const GROOVE16_GAME = {
  key: 'g16', kind: 'g16', items: GROOVES16, title: '🥁 מקצבי שש-עשרה', word: 'מקצב', backLabel: 'כל מקצבי השש-עשרה',
  steps: STEPS, START: 54, TARGET: 92, FLOOR: 40, counts: COUNTS16, sayCount: true, dyn: 'none',
  notation: item => ({ sub: 4, slots: item.slots.map(s => s && { hand: s.hand === 'K' ? 'K' : s.hand, drums: s.drums }) }),
  intro: 'מקצבים עם שש-עשרה: קודם הידיים על ההיי-האט בשש-עשרה, ואחר כך הבס מנגן מקומות של שש-עשרה. סופרים "1 e + a". בתופים חשמליים אני בודק כל תוף לחוד.',
  menuLine: (rec, played) => rec ? (played ? `ממשיכים עם מקצב ${rec.n}?` : `בוא ננגן מקצבי שש-עשרה! מתחילים ממקצב ${rec.n}.`) : 'כל המקצבים עם כוכבים! נסה להגיע לשלושה כוכבים בכולם.',
  hint: 'ספרו בקול 1 e + a. ✕ = היי-האט, ● = סנר ובס.',
  firstSay: 'קודם תקשיב, ואז תנגן איתי.',
  praise3: 'וואו! מקצב של מתופף מקצועי!',
  tips: {
    kit_hat: 'ההיי-האט לא שווה. תנגן רק את השש-עשרה בהיי-האט כמה פעמים, ואז תוסיף את השאר.',
    kit_kick: 'הבס לא נופל בזמן. תנגן רק את הבס עם הספירה בקול, ואז תוסיף את הידיים.',
    kit_snare: 'הסנר לא בדיוק על 2 ו-4. היד צריכה לקפוץ מההיי-האט לסנר ולחזור מהר.',
    extra: 'שמעתי מכות עודפות. כשהבס והיד נוחתים ביחד, שינחתו באותו רגע.',
  },
  cyc: item => item.slots.map((s, k) => s && { col: k, hand: s.hand === 'K' ? 'L' : s.hand, acc: false }).filter(Boolean),
};


// ---------- more grooves and fills ----------
// Disco with the hi-hat opening on the "+", hi-hat openings in a rock beat, three Mediterranean rhythms
// played on the kit, and fills built on doubles and paradiddles around the toms.
// A spec lists the 16 steps of each drum ('x' plays, 'o' on the hi-hat is an open hi-hat); stick gives the hands.
const ADV_ROWS = [['hat', 'היי-האט'], ['crash', 'קראש'], ['snare', 'סנר'], ['tom1', 'טום 1'], ['tom2', 'טום 2'], ['tom3', 'פלור'], ['kick', 'בס']];
const ADV = [
  { short: 'דיסקו', hat: 'x-o-x-o-x-o-x-o-', snare: '----x-------x---', kick: 'x---x---x---x---',
    how: 'הבס על כל טיק, הסנר על 2 ו-4, וההיי-האט נפתח על כל +. פותחים את הרגל השמאלית על ה-+ וסוגרים על הטיק.' },
  { short: 'דיסקו בשש-עשרה', stick: 'RLRLRLRLRLRLRLRL', hat: 'xxox-xoxxxox-xox', snare: '----x-------x---', kick: 'x---x---x---x---',
    how: 'שתי הידיים על ההיי-האט בשש-עשרה, וההיי-האט נפתח על כל +. ב-2 וב-4 יד ימין קופצת לסנר.' },
  { short: 'פתיחה בסוף התיבה', hat: 'x-x-x-x-x-x-x-o-', snare: '----x-------x---', kick: 'x-------x-x-----',
    how: 'מקצב רוק רגיל, וההיי-האט נפתח רק על ה-+ של 4. סוגרים אותו בדיוק על 1 של התיבה הבאה.' },
  { short: 'פתיחה על 2+ ו-4+', hat: 'x-x-x-o-x-x-x-o-', snare: '----x-------x---', kick: 'x-------x-------',
    how: 'ההיי-האט נפתח פעמיים בתיבה: אחרי הסנר של 2 ואחרי הסנר של 4.' },
  { short: 'מקסום', hat: 'x-x-x-x-x-x-x-x-', snare: '--x---x-----x---', kick: 'x-------x-------',
    how: 'קצב עתיק מהמזרח התיכון: דוּם תֶּק, תֶּק דוּם, תֶּק. הבס הוא הדוּם, הסנר הוא התֶּק, והיד הימנית שומרת שמיניות.' },
  { short: 'בלדי', hat: 'x-x-x-x-x-x-x-x-', snare: '------x-----x---', kick: 'x-x-----x-------',
    how: 'קרוב למקסום, אבל מתחיל בשני דוּם: דוּם דוּם, תֶּק דוּם, תֶּק. הבס ממש קופץ בהתחלה.' },
  { short: 'שלוש-שלוש-שתיים', hat: 'x-x-x-x-x-x-x-x-', snare: '---x--x----x--x-', kick: 'x-------x-------',
    how: 'שלוש, שלוש, שתיים: הבס על 1 ועל 3, והסנר אחרי שלוש שש-עשרה ועוד שלוש. מקצב של ים ושל ריקוד.' },
  { short: 'פיל זוגות', stick: 'RRLLRRLLRRLLRRLL', snare: 'xxxx------------', tom1: '----xxxx--------', tom2: '--------xxxx----', tom3: '------------xxxx',
    how: 'זוגות בשש-עשרה, וכל טיק תוף אחר: סנר, טום 1, טום 2 ופלור. הזוגות שווים, בלי לרוץ.' },
  { short: 'זוגות ובס', stick: 'RRLLRRLLRRLLRRLL', snare: 'xxxx------------', tom1: '----xxxx--------', tom3: '--------xxxxxxxx', kick: 'x---x---x---x---',
    how: 'אותם זוגות, והבס מנגן על כל טיק ביחד עם יד ימין.' },
  { short: 'פיל פרדידל', stick: 'RLRRLRLLRLRRLRLL', tom1: 'x-xx-x--x-xx-x--', snare: '-x--x-xx-x--x-xx',
    how: 'פרדידל בשש-עשרה: כל ה-R על טום 1, וכל ה-L על הסנר.' },
  { short: 'פרדידל סביב הטומים', stick: 'RLRRLRLLRLRRLRLL', tom1: 'x-xx------------', tom2: '-----x----------', tom3: '--------x-xx-x--', snare: '-x--x-xx-x--x-xx',
    how: 'אותו פרדידל, והיד הימנית יורדת בטומים: טום 1, טום 2 ואז הפלור. היד השמאלית נשארת על הסנר.' },
  { short: 'פרדידל עם בס', stick: 'RLRKLRLKRLRKLRLK', tom1: 'x-x--x--x-x--x--', snare: '-x--x-x--x--x-x-', kick: '---x---x---x---x',
    how: 'פרדידל שבו הזוג הוחלף בבס: R L R K, L R L K. אף פעם לא שני תופים ביחד.' },
  { short: 'פיל וקראש', stick: 'R---RRLLRRLLRRLL', crash: 'x---------------', kick: 'x---------------', snare: '----xxxx--------', tom1: '--------xxxx----', tom3: '------------xxxx',
    how: 'קראש ובס על 1, ואז זוגות על הסנר, טום 1 והפלור. בסוף הפיל חוזרים לקראש.' },
];
export const ADVANCED = ADV.map((d, i) => {
  const rows = ADV_ROWS.filter(([cls]) => d[cls]).map(([cls, name]) => ({ cls, name,
    on: [...d[cls]].map((c, k) => (c === 'x' || c === 'o' ? k : -1)).filter(k => k >= 0),
    ...(cls === 'hat' && d.hat.includes('o') ? { open: [...d.hat].map((c, k) => (c === 'o' ? k : -1)).filter(k => k >= 0) } : {}) }));
  const slots = Array.from({ length: STEPS }, (_, k) => {
    const on = rows.filter(r => r.on.includes(k)); if (!on.length) return null;
    const drums = on.map(r => (r.open && r.open.includes(k) ? 'ohat' : r.cls));
    const st = d.stick && d.stick[k] !== '-' ? d.stick[k] : null;
    const hand = st || (on.every(r => r.cls === 'kick') ? 'K' : (on.length === 1 && on[0].cls === 'snare' && k % 2 ? 'L' : 'R'));
    return { hand, drums };
  });
  return { id: 'adv_' + (i + 1), n: i + 1, short: d.short, title: `${d.stick ? 'פיל' : 'מקצב'} ${i + 1}: ${d.short}`, how: d.how, rows, slots };
});
export const ADVANCED_BY_ID = Object.fromEntries(ADVANCED.map(x => [x.id, x]));
export const ADVANCED_GAME = {
  key: 'adv', kind: 'adv', items: ADVANCED, title: '🌊 מקצבים ופילים', word: 'תרגיל', backLabel: 'כל המקצבים והפילים',
  steps: STEPS, START: 54, TARGET: 92, FLOOR: 40, counts: COUNTS16, sayCount: true, dyn: 'none',
  notation: item => ({ sub: 4, slots: item.slots.map(s => s && { hand: s.hand, drums: s.drums }) }),
  intro: 'דיסקו עם היי-האט שנפתח, פתיחות של היי-האט, שלושה קצבים מהים התיכון, ופילים של זוגות ופרדידלים סביב הטומים. ○ = היי-האט פתוח. בתופים חשמליים אני בודק כל תוף לחוד.',
  menuLine: (rec, played) => rec ? (played ? `ממשיכים עם ${rec.title}?` : `בוא ננסה מקצבים ופילים חדשים! מתחילים מ${rec.title}.`) : 'הכל עם כוכבים! נסה להגיע לשלושה כוכבים בכולם.',
  hint: 'ספרו בקול 1 e + a. ✕ = היי-האט, ○ = היי-האט פתוח, ● = תופים.',
  firstSay: 'קודם תקשיב, ואז תנגן איתי.',
  praise3: 'וואו! זה נשמע כמו להקה אמיתית!',
  tips: {
    kit_hat: 'ההיי-האט לא שווה. תנגן רק את ההיי-האט כמה פעמים, עם הפתיחות, ואז תוסיף את השאר.',
    kit_kick: 'הבס לא נופל בזמן. תנגן רק את הבס עם הספירה בקול, ואז תוסיף את הידיים.',
    kit_snare: 'הסנר לא בדיוק במקום. תספור בקול ותאט קצת.',
    extra: 'שמעתי מכות עודפות. כשהבס והיד נוחתים ביחד, שינחתו באותו רגע.',
    unsteady: 'המרווחים זזים. בפילים, הזוגות צריכים להיות שווים בדיוק כמו המכות הבודדות.',
  },
  cyc: item => item.slots.map((s, k) => s && { col: k, hand: s.hand === 'K' ? 'L' : s.hand, acc: false }).filter(Boolean),
};
