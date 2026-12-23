// The reading course: chapters of short exercises, each a few bars read off a scrolling score.
// Written for Ritmo; the order follows the teaching plan in the roadmap (long notes, 8ths, 16ths in steps,
// dotted notes, triplets). Bars use score.js tokens. Pure data, tested in node.

const L = (id, title, bars, bpm = 60) => ({ id, title, bars, bpm });

export const CHAPTERS = [
  { id: 'c1', title: 'רבע, חצי ושלם', color: '#FF8A2A',
    intro: 'כל תו אומר כמה זמן הוא נמשך. תו רבע נמשך פעמה אחת, טיק אחד של המטרונום. תו חצי נמשך שתי פעמות, ותו שלם ארבע, כל התיבה. מכים פעם אחת בתחילת התו וסופרים בקול עד שהוא נגמר. הפסקה היא שקט באותו אורך: לא מכים, אבל ממשיכים לספור.',
    lessons: [
      L('c1l1', 'רבעים', ['q q q q', 'q q q q', 'q q q q', 'q q q q']),
      L('c1l2', 'חצאים', ['h h', 'q q h', 'h q q', 'h h']),
      L('c1l3', 'שלם', ['w', 'q q q q', 'h h', 'w']),
      L('c1l4', 'הפסקת רבע', ['q rq q rq', 'rq q rq q', 'q q rq q', 'q rq rq q']),
      L('c1l5', 'הפסקת חצי ושלם', ['h rh', 'rh h', 'q q rh', 'rw']),
      L('c1l6', 'הכל ביחד', ['q q h', 'rq q q q', 'h rq q', 'w']),
    ] },
  { id: 'c2', title: 'שמיניות', color: '#FFC433',
    intro: 'שמינית נמשכת חצי פעמה, אז בכל טיק נכנסות שתיים. סופרים "1 + 2 +": המספר על הטיק, ה-+ באמצע בין שני טיקים. שמיניות מחוברות בקו למעלה. ימין על המספרים, שמאל על ה-+.',
    lessons: [
      L('c2l1', 'שמיניות', ['e e e e e e e e', 'q q e e e e', 'e e e e q q', 'e e e e e e e e']),
      L('c2l2', 'רבעים ושמיניות', ['q e e q e e', 'e e q e e q', 'q q e e q', 'e e e e h']),
      L('c2l3', 'הפסקת שמינית', ['re e re e re e re e', 'q re e q re e', 're e re e q q', 'e e re e q q']),
      L('c2l4', 'מעורב', ['e e q re e q', 'q e e re e q', 'e e e e re e q', 'h e e q']),
    ] },
  { id: 'c3', title: 'שש-עשרה', color: '#2DBE7E',
    intro: 'שש-עשרה נמשכת רבע פעמה: ארבע בכל טיק. סופרים "1 e + a". יש להן שני קווים למעלה. לומדים בשלבים: קודם ארבע רצופות, אחר כך שתיים ושמינית ("1 e +"), ואז שמינית ושתיים ("1 + a").',
    lessons: [
      L('c3l1', 'ארבע רצופות', ['s s s s q s s s s q', 's s s s s s s s h', 'q s s s s q s s s s', 's s s s s s s s s s s s s s s s'], 56),
      L('c3l2', '1 e +', ['s s e s s e s s e s s e', 'q s s e q s s e', 's s e q s s e q', 's s e s s e h'], 56),
      L('c3l3', '1 + a', ['e s s e s s e s s e s s', 'q e s s q e s s', 'e s s q e s s q', 'e s s e s s h'], 56),
      L('c3l4', 'מעורב', ['s s e e s s q s s s s', 'e s s s s e q q', 's s s s e s s s s e q', 'e s s s s e h'], 54),
    ] },
  { id: 'c4', title: 'תווים מנוקדים', color: '#3B8BF6',
    intro: 'נקודה ליד תו מאריכה אותו בחצי. רבע מנוקד נמשך פעמה וחצי, ואחריו בדרך כלל שמינית שמשלימה. שמינית מנוקדת נמשכת שלושה רבעים של פעמה, ואחריה שש-עשרה: "1 . . a".',
    lessons: [
      L('c4l1', 'רבע מנוקד', ['q. e q q', 'q. e q. e', 'h q. e', 'q. e h']),
      L('c4l2', 'שמינית מנוקדת', ['e. s e. s e. s e. s', 'q e. s q e. s', 'e. s q e. s q', 'e. s e e q q'], 56),
    ] },
  { id: 'c5', title: 'טריולות', color: '#B266F0',
    intro: 'טריולה היא שלוש מכות שוות בפעמה אחת, במקום שתיים. יש מעליהן 3 קטן. סופרים "1 ו ה, 2 ו ה", ומכים ימין-שמאל-ימין. הכי חשוב: שלוש מכות שוות, לא שתיים מהירות ואחת איטית.',
    lessons: [
      L('c5l1', 'טריולות', ['t t t t t t t t t t t t', 'q t t t q t t t', 't t t q t t t q', 't t t t t t h']),
      L('c5l2', 'טריולות ושמיניות', ['t t t e e t t t e e', 'q q t t t q', 'e e t t t e e t t t', 't t t t t t e e q']),
    ] },
];

export const LESSONS = CHAPTERS.flatMap(c => c.lessons.map(l => ({ ...l, chapter: c.id })));
export const LESSON_BY_ID = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const PASS_STARS = 2;
// a lesson opens when the one before it has at least two stars
export function lessonOpen(id, starsOf) {
  const i = LESSONS.findIndex(l => l.id === id);
  return i <= 0 || starsOf(LESSONS[i - 1].id) >= PASS_STARS;
}
