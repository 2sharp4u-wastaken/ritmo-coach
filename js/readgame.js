// Reading games: bars the child has never seen, read at sight. Practice gives two new bars each time;
// a belt test gives four, and passing it earns that reading belt. Belts open one after another.
import { audio } from './audio.js';
import { TIPS } from './grader.js';
import * as store from './store.js';
import { render, coachHTML, say, mood, $, $$, esc, confetti, stopSpeaking, toast } from './ui.js';
import { parseScore, scoreSVG } from './score.js';
import { READ_BELTS, READ_BELT_BY_ID, genBars, rng, TEST_BARS, PRACTICE_BARS, beltPassed, beltOpen } from './readgen.js';
import { take, placeHead, prepareMic } from './reading.js';

export function beltState(p, id) {
  p.readBelts = p.readBelts || {};
  if (!p.readBelts[id]) p.readBelts[id] = { earned: 0, tests: 0, best: 0, practice: 0, streak: 0, bestStreak: 0 };
  return p.readBelts[id];
}
export const beltsEarned = p => READ_BELTS.filter(b => beltState(p, b.id).earned).length;
const isOpen = (p, i) => !!p.settings.openAll || beltOpen(i, id => beltState(p, id).earned);

export function readGamesMenu(p, back) {
  const next = READ_BELTS.find((b, i) => !beltState(p, b.id).earned && isOpen(p, i));
  const line = next ? `קוראים תיבות חדשות. החגורה הבאה: ${next.name}.` : 'יש לך את כל חגורות הקריאה! אפשר להמשיך לתרגל ולשבור את השיא.';
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">🎲 קריאה מהדף</h2><span class="chip">🥋 ${beltsEarned(p)} / 5</span></div>
    ${coachHTML(line)}
    <p class="muted small">כל פעם מופיעות תיבות חדשות שעוד לא ראית. בתרגול יש שתי תיבות, ובמבחן החגורה ארבע. עוברים מבחן עם ציון 80 בלי תיבה שהתפספסה.</p>
    <div class="beltlist">${READ_BELTS.map((b, i) => { const st = beltState(p, b.id), open = isOpen(p, i);
      return `<div class="card col beltcard ${st.earned ? 'earned' : ''} ${open ? '' : 'lock'}" style="--u:${b.color}">
        <div class="row"><span class="rbadge">${st.earned ? '🥋' : open ? i + 1 : '🔒'}</span><b class="grow">חגורת קריאה ${i + 1}: ${esc(b.name)}</b>${st.bestStreak ? `<span class="chip small">🔥 שיא ${st.bestStreak}</span>` : ''}</div>
        <div class="row" style="gap:8px"><button class="btn" data-prac="${b.id}" ${open ? '' : 'disabled'}>תרגול</button><button class="btn primary" data-test="${b.id}" ${open ? '' : 'disabled'}>${st.earned ? 'מבחן שוב' : 'מבחן חגורה'}</button></div></div>`; }).join('')}</div>`);
  say(line);
  $('#back').onclick = () => { stopSpeaking(); back(); };
  $$('[data-prac]').forEach(b => b.onclick = () => gameScreen(p, READ_BELT_BY_ID[b.dataset.prac], 'practice', back));
  $$('[data-test]').forEach(b => b.onclick = () => gameScreen(p, READ_BELT_BY_ID[b.dataset.test], 'test', back));
}

function gameScreen(p, belt, mode, back, keep = null, result = null) {
  const st = beltState(p, belt.id), test = mode === 'test';
  const src = keep || genBars(belt, test ? TEST_BARS : PRACTICE_BARS, rng());
  const bars = parseScore(src), { svg, marks } = scoreSVG(bars);
  let bpm = test ? belt.bpm : (p.settings.readBpm && p.settings.readBpm[belt.id]) || belt.bpm;
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חגורות הקריאה">→</button><h2 class="grow">${test ? 'מבחן' : 'תרגול'}: ${esc(belt.name)}</h2>${!test && st.streak ? `<span class="chip">🔥 ${st.streak}</span>` : ''}</div>
    ${coachHTML('')}
    <div class="stagecard">
      <div class="hwinfo"><span>${test ? `ארבע תיבות · ${belt.bpm} פעימות בדקה` : 'שתי תיבות חדשות'}</span><span class="tnum">${st.best ? `הכי טוב: ${st.best}` : ''}</span></div>
      <div class="score" id="score" dir="ltr">${svg}</div>
      <div class="bigcount tnum" id="bigcount" aria-hidden="true"></div>
    </div>
    ${result ? `<div class="card col" id="lastResult"><div class="row"><b class="grow">ציון ${result.m.score}</b>${result.passed != null ? `<span class="chip">${result.passed ? '🥋 עברת!' : 'עוד לא'}</span>` : ''}</div></div>` : ''}
    <div class="col" id="ctl" style="align-items:center">
      ${test ? `<span class="chip tnum">🥁 ${bpm}</span>` : `<div class="row" style="justify-content:center"><button class="btn" id="slower" aria-label="לאט יותר">🐢 −</button><span class="chip tnum" id="bpmLbl">🥁 ${bpm}</span><button class="btn" id="faster" aria-label="מהר יותר">+ 🐇</button></div>`}
      <div class="row" style="justify-content:center"><button class="btn" id="fresh">🎲 תיבות אחרות</button><button class="btn primary huge" id="play">${result ? 'עוד פעם' : 'לנגן!'}</button></div>
    </div>`);
  placeHead(bars, -1);
  if (!test) {
    const setBpm = v => { bpm = Math.max(40, Math.min(120, v)); (p.settings.readBpm = p.settings.readBpm || {})[belt.id] = bpm; store.save(); $('#bpmLbl').textContent = `🥁 ${bpm}`; };
    $('#slower').onclick = () => setBpm(bpm - 4); $('#faster').onclick = () => setBpm(bpm + 4);
  }
  $('#back').onclick = () => { audio.stopAll(); stopSpeaking(); readGamesMenu(p, back); };
  $('#fresh').onclick = () => gameScreen(p, belt, mode, back);
  $('#play').onclick = async () => {
    $$('#ctl button, #back').forEach(b => b.disabled = true);
    await audio.init(); stopSpeaking();
    const hadCalib = !!store.calib(p);
    if (!await prepareMic(p) || !hadCalib) return gameScreen(p, belt, mode, back, src);
    const m = await take(p, bars, marks, bpm, {});
    if (!m) return gameScreen(p, belt, mode, back, src);
    const res = after(p, belt, mode, bpm, m);
    // a passed practice moves on to new bars; anything else keeps the same bars to try again
    gameScreen(p, belt, mode, back, test || m.score < 80 ? src : null, res);
  };
  if (result) say(result.line, { mood: result.m.score >= 80 ? 'cheer' : null }).then(() => mood(null));
  else say(test ? 'מבחן חגורה: ארבע תיבות שלא ראית. סופרים ארבע ומתחילים.' : 'תסתכל על התיבות, תספור בראש, וכשמוכן לוחצים לנגן.');
}

function after(p, belt, mode, bpm, m) {
  const st = beltState(p, belt.id), test = mode === 'test';
  st.best = Math.max(st.best, m.score);
  let passed = null, line;
  const w = m.weak[0], tip = w && TIPS[w] ? TIPS[w].say : '';
  if (test) {
    st.tests++; passed = beltPassed(m, m.round);
    if (passed && !st.earned) { st.earned = Date.now(); audio.sfx('big'); confetti(140); }
    line = passed ? `כל הכבוד! קיבלת את חגורת הקריאה ${READ_BELTS.indexOf(belt) + 1}!` : `ציון ${m.score}. כדי לעבור צריך 80 בלי תיבה שהתפספסה. ${tip}`;
  } else {
    st.practice++;
    if (m.score >= 80) { st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); audio.sfx('win'); } else { st.streak = 0; audio.sfx('soft'); }
    line = m.score >= 80 ? (st.streak >= 3 ? `${st.streak} ברצף! הנה תיבות חדשות.` : 'יפה! הנה תיבות חדשות.') : `ציון ${m.score}. ננסה שוב את אותן תיבות. ${tip}`;
  }
  const xp = Math.round(m.score / 10) + (passed ? 20 : 0); p.xp += xp;
  store.addRound(p, { ts: Date.now(), skill: belt.id, bpm, score: m.score, weak: m.weak, kind: test ? 'readtest' : 'read', cnt: m.cnt, meanOff: m.meanOff, sd: m.sd });
  store.tallyWeak(p, m.weak); store.save();
  return { m, passed, line };
}
