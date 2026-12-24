// The learning path. The coach walks through it in order; the child never picks.
// pattern: one cycle of sticking. '>' before a letter = accent. sub = notes per metronome beat.

export const BELTS = [
  { id: 'white',  name: 'חגורה לבנה',  color: '#F2F4F8', ink: '#5D6B8A' },
  { id: 'yellow', name: 'חגורה צהובה', color: '#FFD33D', ink: '#6B4E00' },
  { id: 'orange', name: 'חגורה כתומה', color: '#FF8A2A', ink: '#5A2600' },
  { id: 'green',  name: 'חגורה ירוקה', color: '#2DBE7E', ink: '#04391F' },
  { id: 'blue',   name: 'חגורה כחולה', color: '#3B6CF6', ink: '#FFFFFF' },
  { id: 'black',  name: 'חגורה שחורה', color: '#1A2747', ink: '#FFD33D' },
  // above black: dan ranks, a black belt with gold stripes
  { id: 'dan1', name: 'חגורה שחורה · דרגה 1', color: '#1A2747', ink: '#FFD33D', stripes: 1 },
  { id: 'dan2', name: 'חגורה שחורה · דרגה 2', color: '#1A2747', ink: '#FFD33D', stripes: 2 },
  { id: 'dan3', name: 'חגורה שחורה · דרגה 3', color: '#1A2747', ink: '#FFD33D', stripes: 3 },
];

export const UNITS = [
  { id: 'u1', title: 'צעדים ראשונים', belt: 1 },
  { id: 'u2', title: 'התאומים',       belt: 2 },
  { id: 'u3', title: 'הפרדידל',       belt: 3 },
  { id: 'u4', title: 'המכה החזקה',    belt: 4 },
  { id: 'u5', title: 'מצב ארנב',      belt: 5 },
  { id: 'u6', title: 'שש-עשרה',       belt: 6 },
  { id: 'u7', title: 'אקצנטים זזים',  belt: 7 },
  { id: 'u8', title: 'גלגולים',       belt: 8 },
];

export const SKILLS = [
  { id: 'r4', unit: 'u1', title: 'ימין צועד', pattern: 'R', sub: 1, start: 60, target: 80,
    teach: ['בוא נתחיל מהבסיס: רק יד ימין.', 'מכה אחת על כל טיק של המטרונום. בדיוק ביחד איתו.', 'המקל קופץ למעלה אחרי כל מכה, כמו כדורסל.'],
    look: 'רק יד ימין. יד שמאל נחה.' },
  { id: 'l4', unit: 'u1', title: 'שמאל צועד', pattern: 'L', sub: 1, start: 60, target: 80,
    teach: ['עכשיו תור יד שמאל.', 'היא בדרך כלל קצת עצלנית, אז נלמד אותה להיות חזקה כמו ימין.', 'מכה על כל טיק.'],
    look: 'רק יד שמאל. יד ימין נחה.' },
  { id: 'rl', unit: 'u1', title: 'ימין-שמאל', pattern: 'RL', sub: 2, start: 60, target: 80,
    teach: ['עכשיו שתי הידיים, אחת אחרי השנייה: ימין, שמאל, ימין, שמאל.', 'שתי מכות על כל טיק.', 'שתי הידיים צריכות להישמע אותו דבר.'],
    look: 'ימין-שמאל-ימין-שמאל, כמו הליכה.' },

  { id: 'dbl1', unit: 'u2', title: 'תאומים לאט', pattern: 'RRLL', sub: 2, start: 50, target: 70,
    teach: ['הכירו את התאומים: שתי מכות באותה יד.', 'ימין-ימין, שמאל-שמאל.', 'המכה השנייה אוהבת להתחבא. אנחנו רוצים לשמוע אותה חזק כמו הראשונה.'],
    look: 'שתיים בימין, שתיים בשמאל.' },
  { id: 'dbl2', unit: 'u2', title: 'תאומים שווים', pattern: 'RRLL', sub: 2, start: 64, target: 84,
    teach: ['עכשיו אותם תאומים, קצת יותר מהר.', 'אני מקשיב במיוחד למכה השנייה. שתהיה חזקה!'],
    look: 'שתיים בימין, שתיים בשמאל. המכה השנייה חזקה.' },

  { id: 'half', unit: 'u3', title: 'חצי פרדידל', pattern: 'RLRR', sub: 2, start: 52, target: 72,
    teach: ['הגיע הזמן לפרדידל! מתחילים מחצי.', 'ימין, שמאל, ימין-ימין.', 'שתי מכות לחוד ואז תאומים.'],
    look: 'ימין-שמאל-ימין-ימין, ושוב מימין.' },
  { id: 'halfL', unit: 'u3', title: 'חצי פרדידל משמאל', pattern: 'LRLL', sub: 2, start: 52, target: 72,
    teach: ['עכשיו אותו דבר, אבל מתחילים בשמאל.', 'שמאל, ימין, שמאל-שמאל.'],
    look: 'שמאל-ימין-שמאל-שמאל.' },
  { id: 'para', unit: 'u3', title: 'הפרדידל המלא', pattern: 'RLRRLRLL', sub: 2, start: 48, target: 66,
    teach: ['עכשיו מחברים את שני החצאים. זה הפרדידל המלא!', 'פָּ-רָה-דִי-דֶל, פָּ-רָה-דִי-דֶל.', 'שים לב: אחרי התאומים, היד השנייה מתחילה.'],
    look: 'R L R R  L R L L — אומרים בקול פרדידל.' },
  { id: 'para2', unit: 'u3', title: 'פרדידל זורם', pattern: 'RLRRLRLL', sub: 2, start: 62, target: 84,
    teach: ['אותו פרדידל, קצת יותר מהר.', 'אם מתבלבלים, לא נורא. אני אוריד מהירות.'],
    look: 'R L R R  L R L L' },

  { id: 'acc1', unit: 'u4', title: 'אקצנט על אחת', pattern: '>RLRL', sub: 2, start: 60, target: 80,
    teach: ['עכשיו לומדים את המכה החזקה, קוראים לה אקצנט.', 'המכה הראשונה מכל ארבע חזקה, השאר רכות.', 'מרימים גבוה רק את המקל של המכה החזקה.'],
    look: 'המכה עם החץ חזקה, השאר נמוך ורך.' },
  { id: 'paraAcc', unit: 'u4', title: 'פרדידל עם אקצנט', pattern: '>RLRR>LRLL', sub: 2, start: 52, target: 72,
    teach: ['עכשיו האקצנט עובר לפרדידל.', 'המכה הראשונה בכל חצי חזקה.', 'זה כבר נשמע כמו מתופף אמיתי!'],
    look: 'R חזק, L R R רך. L חזק, R L L רך.' },

  { id: 'boss', unit: 'u5', title: 'מבחן האלוף', pattern: '>RLRR>LRLL', sub: 4, start: 46, target: 64,
    teach: ['זה השלב האחרון: פרדידל מהיר, ארבע מכות על כל טיק.', 'מתחילים לאט ומגבירים לאט.', 'מי שעובר את זה מקבל חגורה שחורה!'],
    look: 'פרדידל עם אקצנט, ארבע מכות על כל טיק.' },

  // after the black belt. '-' is a rest: the slot is counted but not played.
  { id: 's16', unit: 'u6', title: 'ארבע בכל טיק', pattern: 'RLRL', sub: 4, start: 50, target: 72,
    teach: ['עכשיו ארבע מכות על כל טיק: שש-עשרה.', 'סופרים 1 e + a, 2 e + a.', 'ימין על 1 ועל +, שמאל על e ועל a.'],
    look: 'R L R L, ארבע בכל טיק, שוות.' },
  { id: 's16e', unit: 'u6', title: '1 e +', pattern: 'RLR-', sub: 4, start: 52, target: 72,
    teach: ['שלוש מכות ושקט אחד: 1 e + ונחים על ה-a.', 'הידיים נשארות באותו סדר, גם כשיש שקט.'],
    look: 'R L R ושקט. ספור בראש את ה-a.' },
  { id: 's16a', unit: 'u6', title: '1 + a', pattern: 'R-RL', sub: 4, start: 52, target: 72,
    teach: ['עכשיו השקט עובר ל-e: מכים על 1, על + ועל a.', 'ימין, שקט, ימין, שמאל. השמאל ממש לפני הטיק הבא.'],
    look: 'R שקט R L. השמאל צמוד לטיק הבא.' },
  { id: 's16d', unit: 'u6', title: 'זוגות מהירים', pattern: 'RRLL', sub: 4, start: 46, target: 66,
    teach: ['התאומים חוזרים, הפעם ארבע מכות בכל טיק.', 'המכה השנייה בכל זוג חזקה כמו הראשונה.'],
    look: 'RR LL בשש-עשרה. המכה השנייה חזקה.' },

  { id: 'accE', unit: 'u7', title: 'אקצנט על e', pattern: 'R>LRL', sub: 4, start: 50, target: 70,
    teach: ['המכה החזקה זזה ממקום 1 למכה השנייה בטיק.', 'רק השמאל עולה גבוה, השאר נמוך.'],
    look: 'R ›L R L. רק ה-e חזק.' },
  { id: 'accAnd', unit: 'u7', title: 'אקצנט על +', pattern: 'RL>RL', sub: 4, start: 50, target: 70,
    teach: ['עכשיו המכה החזקה באמצע הטיק, על ה-+.', 'תגיד בקול 1 e + a ותדגיש את ה-+.'],
    look: 'R L ›R L. ה-+ חזק.' },
  { id: 'accA', unit: 'u7', title: 'אקצנט על a', pattern: 'RLR>L', sub: 4, start: 48, target: 68,
    teach: ['המכה החזקה האחרונה בטיק, ממש לפני הטיק הבא.', 'זה הכי קשה: לא למהר אל הטיק.'],
    look: 'R L R ›L. ה-a חזק.' },
  { id: 'accMove', unit: 'u7', title: 'האקצנט הנודד', pattern: '>RLRLR>LRLRL>RLRLR>L', sub: 4, start: 46, target: 64,
    teach: ['בכל טיק האקצנט במקום אחר: על 1, על e, על +, על a.', 'כל ארבעת האקצנטים שלמדת, ברצף אחד.'],
    look: 'האקצנט זז צעד אחד קדימה בכל טיק.' },

  { id: 'roll5', unit: 'u8', title: 'גלגול 5 מכות', pattern: 'RRLL>R---LLRR>L---', sub: 4, start: 48, target: 68,
    teach: ['שני זוגות ומכה חזקה: זה גלגול של חמש מכות.', 'אחרי המכה החזקה נחים, ואז מתחילים ביד השנייה.'],
    look: 'RR LL ›R, שקט, LL RR ›L, שקט.' },
  { id: 'roll7', unit: 'u8', title: 'גלגול 7 מכות', pattern: 'RRLLRR>L-LLRRLL>R-', sub: 4, start: 46, target: 66,
    teach: ['שלושה זוגות ומכה חזקה: שבע מכות.', 'הזוגות שווים, והמכה האחרונה בולטת.'],
    look: 'RR LL RR ›L, שקט. ואז מהצד השני.' },
  { id: 'roll9', unit: 'u8', title: 'גלגול 9 מכות', pattern: 'RRLLRRLL>R-------', sub: 4, start: 44, target: 64,
    teach: ['ארבעה זוגות ומכה חזקה: תשע מכות.', 'אחר כך נחים עד סוף התיבה. סופרים בשקט.', 'מי שעובר את זה מקבל דרגה 3!'],
    look: 'RR LL RR LL ›R, ונחים.' },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map(s => [s.id, s]));

// Parse pattern into slots: [{hand:'R', acc:false}, ...]. '-' is a rest ({ rest: true });
// a lowercase letter before a stroke is a grace note (a flam, or a drag with two).
export function parsePattern(p) {
  const out = []; let acc = false, grace = 0, gh = null;
  for (const c of p) {
    if (c === '>') { acc = true; continue; }
    if (c === 'l' || c === 'r') { grace++; gh = c.toUpperCase(); continue; }
    if (c === '-') { out.push({ rest: true }); acc = false; grace = 0; continue; }
    if (c === 'R' || c === 'L') { out.push({ hand: c, acc, ...(grace ? { graceN: grace, grace: gh } : {}) }); acc = false; grace = 0; }
  }
  return out;
}
export function unitOf(skill) { return UNITS.find(u => u.id === skill.unit); }
export function isLastInUnit(skill) { const list = SKILLS.filter(s => s.unit === skill.unit); return list[list.length - 1].id === skill.id; }
