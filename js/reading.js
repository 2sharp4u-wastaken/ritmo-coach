// The reading course: chapters of short exercises read off a scrolling score with a playhead in time with the click.
// Lessons open one after the other (two stars to open the next). Grading is timing only, by mic or kit.
import { audio } from './audio.js';
import { Grader, TIPS } from './grader.js';
import * as store from './store.js';
import { render, coachHTML, say, mood, $, $$, esc, confetti, keepAwake, starsHTML, stopSpeaking, toast } from './ui.js';
import { calibrationFlow, ensureMic, applyCalib, micErrorHTML } from './calib.js';
import { parseScore, scoreSVG, scoreRound, xAt } from './score.js';
import { CHAPTERS, LESSONS, LESSON_BY_ID, lessonOpen, PASS_STARS } from './readcourse.js';
import { readGamesMenu, beltsEarned } from './readgame.js';

const COUNT_IN = 4, STEP = 4, MIN_BPM = 40, MAX_BPM = 120;

export function readState(p, id) {
  p.read = p.read || {};
  if (!p.read[id]) p.read[id] = { stars: 0, best: 0, bpm: null, plays: 0, lastTs: 0 };
  return p.read[id];
}
export const readStars = p => LESSONS.reduce((a, l) => a + readState(p, l.id).stars, 0);
const starsOf = p => id => readState(p, id).stars;
const isOpen = (p, id) => !!p.settings.openAll || lessonOpen(id, starsOf(p));

let log = null;
export function readMenu(p, onExit) {
  if (!log) log = { ts: Date.now(), rounds: 0, xp: 0, best: 0, seconds: 0 };
  const next = LESSONS.find(l => readState(p, l.id).stars < PASS_STARS && isOpen(p, l.id));
  const line = !next ? 'סיימת את כל קורס הקריאה! אפשר לחזור לכל שיעור ולנסות לקבל שלושה כוכבים.'
    : readState(p, next.id).plays ? `ממשיכים לקרוא: ${next.title}.` : `בוא נלמד לקרוא תווים! השיעור הבא: ${next.title}.`;
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">📖 קריאת תווים</h2><span class="chip">⭐ ${readStars(p)} / ${LESSONS.length * 3}</span></div>
    ${coachHTML(line)}
    <button class="card row readgames" id="readGames"><span class="sic">🎲</span><span class="grow col" style="gap:2px;align-items:flex-start"><b>קריאה מהדף וחגורות קריאה</b><small class="muted">תיבות חדשות בכל פעם, ומבחן לכל חגורה</small></span><span class="chip">🥋 ${beltsEarned(p)} / 5</span></button>
    <div class="journey">${CHAPTERS.map((c, ci) => `<div class="unit" style="--u:${c.color}">
      <h3><span class="unum">${ci + 1}</span><span class="grow">${esc(c.title)}</span></h3>
      <details class="rintro"><summary class="small">מה לומדים כאן?</summary><p class="small">${esc(c.intro)}</p></details>
      <div class="nodes">${c.lessons.map(l => { const st = readState(p, l.id), open = isOpen(p, l.id), done = st.stars >= PASS_STARS;
        return `<button class="node ${done ? 'done' : open ? (next && next.id === l.id ? 'now' : 'open') : 'locked'}" data-les="${l.id}"><span class="dot">${done ? '✓' : open ? '▶' : '🔒'}</span><div class="grow"><div class="t">${esc(l.title)}</div><div class="s">${l.bars.length} תיבות · ${st.bpm || l.bpm} פעימות בדקה</div></div>${st.plays ? starsHTML(st.stars) : ''}</button>`; }).join('')}</div>
    </div>`).join('')}</div>`);
  say(line);
  $('#back').onclick = () => {
    stopSpeaking();
    if (log.rounds) store.finishSession(p, { ts: log.ts, dur: Math.round(log.seconds), rounds: log.rounds, xp: log.xp, best: log.best, events: [], read: true });
    log = null; onExit();
  };
  $('#readGames').onclick = () => readGamesMenu(p, () => readMenu(p, onExit));
  $$('[data-les]').forEach(b => b.onclick = () => {
    if (!isOpen(p, b.dataset.les)) return toast('השיעור ייפתח אחרי שתקבל שני כוכבים בשיעור הקודם 🔒');
    lessonScreen(p, LESSON_BY_ID[b.dataset.les], onExit);
  });
}

function lessonScreen(p, les, onExit, result = null) {
  const st = readState(p, les.id), ch = CHAPTERS.find(c => c.id === les.chapter);
  const bars = parseScore(les.bars), { svg, marks } = scoreSVG(bars);
  let bpm = st.bpm || les.bpm;
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="כל השיעורים">→</button><h2 class="grow">${esc(les.title)}</h2>${starsHTML(st.stars)}</div>
    ${coachHTML('')}
    <div class="stagecard">
      <div class="hwinfo"><span>${esc(ch.title)}</span><span class="tnum">${st.best ? `הכי טוב: ${st.best}` : ''}</span></div>
      <div class="score" id="score" dir="ltr">${svg}</div>
      <div class="bigcount tnum" id="bigcount" aria-hidden="true"></div>
      <p class="lookhint">סופרים בקול עם המספרים שמעל התווים. הקו הכתום זז בקצב, ומכים כשהוא מגיע לתו.</p>
    </div>
    ${result ? resultHTML(result) : ''}
    <div class="col" id="ctl" style="align-items:center">
      <div class="row" style="justify-content:center"><button class="btn" id="slower" aria-label="לאט יותר">🐢 −</button><span class="chip tnum" id="bpmLbl">🥁 ${bpm}</span><button class="btn" id="faster" aria-label="מהר יותר">+ 🐇</button></div>
      <div class="row" style="justify-content:center"><button class="btn" id="listen">🔊 להקשיב</button><button class="btn primary huge" id="play">${result ? 'עוד פעם' : 'לנגן!'}</button></div>
    </div>`);
  placeHead(bars, -1);
  if (result) requestAnimationFrame(() => { const f = $('#ringFg'); if (f) f.style.strokeDashoffset = 2 * Math.PI * 52 * (1 - result.m.score / 100); });
  const setBpm = v => { bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, v)); st.bpm = bpm; store.save(); $('#bpmLbl').textContent = `🥁 ${bpm}`; };
  $('#slower').onclick = () => setBpm(bpm - STEP);
  $('#faster').onclick = () => setBpm(bpm + STEP);
  $('#back').onclick = () => { audio.stopAll(); stopSpeaking(); readMenu(p, onExit); };
  $('#listen').onclick = async () => {
    await audio.init(); stopSpeaking();
    await take(p, bars, marks, bpm, { demo: true });
    lessonScreen(p, les, onExit, result);
  };
  $('#play').onclick = async () => {
    $$('#ctl button, #back').forEach(b => b.disabled = true);
    await audio.init(); stopSpeaking();
    const hadCalib = !!store.calib(p);
    if (!await prepareMic(p) || !hadCalib) return lessonScreen(p, les, onExit);
    const m = await take(p, bars, marks, bpm, {});
    if (!m) return lessonScreen(p, les, onExit, result);
    lessonScreen(p, les, onExit, afterTake(p, les, bpm, m));
  };
  if (result) say(result.line, { mood: result.m.stars >= 2 ? 'cheer' : null }).then(() => mood(null));
  else say(st.plays ? 'מוכן? קודם סופרים ארבע, ואז קוראים.' : 'קודם תקשיב ותסתכל על הקו, ואז תנגן בעצמך.');
}

// moves the playhead to a moment (in beats from the first bar) and scrolls the score to keep it in view
export function placeHead(bars, beat) {
  const box = $('#score'), ph = $('#phead'); if (!box || !ph) return;
  const x = xAt(Math.max(0, beat), bars.length);
  ph.setAttribute('x', String(x - 1.5));
  box.scrollLeft = Math.max(0, x - box.clientWidth * 0.3);
}

export async function prepareMic(p) {
  const res = await ensureMic(p);
  if (!res.ok) {
    render(`${coachHTML('')}<div class="card col">${micErrorHTML(res.reason)}<div class="row"><button class="btn" id="back">חזרה</button></div></div>`);
    say('אני צריך את המיקרופון כדי לשמוע אותך. בקש עזרה מאבא או אמא.');
    await new Promise(ok => $('#back').onclick = ok);
    return false;
  }
  if (!store.calib(p) && !await calibrationFlow(p)) return false;
  applyCalib(p);
  return true;
}

export function take(p, bars, marks, bpm, { demo = false }) {
  return new Promise(resolve => {
    const c = store.calib(p) || { latency: 0.08, bleed: 0 };
    applyCalib(p);
    const t0 = audio.now() + 0.5 + COUNT_IN * 60 / bpm, round = scoreRound(bars, bpm, t0, COUNT_IN);
    audio.config({ refractory: Math.max(0.035, round.iv * 0.45), enabled: !demo });
    round.clicks.forEach(k => audio.click(k.t, k.strong));
    if (demo) round.notes.forEach(n => audio.guide(n.t, n.hand, false));
    if (window.__ritmo && window.__ritmo.onRound && !demo) window.__ritmo.onRound(round);
    const g = new Grader(round, { latency: c.latency, bleed: p.settings.headphones ? 0 : c.bleed, hitLevel: c.hitLevel || 0 });
    const els = $$('#score .sn');
    els.forEach(e => e.classList.remove('on', 'perfect', 'good', 'early', 'late', 'miss'));
    const mark = (n, j) => { const e = els[n.mi]; if (e) { e.classList.remove('on'); e.classList.add(j); } };
    const offOn = demo ? () => {} : audio.onOnset(o => {
      if (o.midi && (o.drum === 'kick' || o.drum === 'pedal' || o.drum === 'splash')) return;
      const r = g.onset({ ...o, hand: undefined }); if (r && !r.extra) mark(r.note, r.judgement === 'perfect' || r.judgement === 'good' ? r.judgement : r.judgement);
    });
    const missT = demo ? 0 : setInterval(() => g.missesUntil(audio.now()).forEach(n => mark(n, 'miss')), 80);
    const outLat = (audio.ctx.outputLatency || audio.ctx.baseLatency) || 0, big = $('#bigcount');
    let raf = 0, lastOn = -1;
    const draw = () => {
      const now = audio.now() - outLat, beat = (now - t0) / round.beat;
      placeHead(bars, beat);
      if (now < t0) { const k = [...round.clicks].reverse().find(x => x.countIn && x.t <= now); if (big) big.textContent = k ? k.n : ''; }
      else {
        if (big) big.textContent = '';
        // the note being played now lights up with its count
        let cur = -1; for (let i = 0; i < marks.length && marks[i].beat <= beat + 0.02; i++) cur = i;
        if (cur !== lastOn) { if (els[lastOn]) els[lastOn].classList.remove('on'); if (els[cur] && !marks[cur].rest) els[cur].classList.add('on'); lastOn = cur; }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    document.body.dataset.awake = '1'; keepAwake(true);
    $('#ctl').innerHTML = `<div class="row" style="justify-content:center"><span class="chip tnum">🥁 ${bpm}</span><button class="btn" id="stop">⏹ עצור</button></div>`;
    let finished = false;
    const done = val => {
      if (finished) return; finished = true;
      cancelAnimationFrame(raf); offOn(); clearInterval(missT); clearTimeout(endT); audio.config({ enabled: true });
      document.body.dataset.awake = ''; keepAwake(false);
      resolve(val);
    };
    $('#stop').onclick = () => { audio.stopAll(); done(null); };
    const endT = setTimeout(() => {
      if (demo) return done({ demo: true });
      const secs = round.end - (t0 - COUNT_IN * 60 / bpm);
      store.addPracticeTime(p, secs);
      done(Object.assign(g.finalize({ surface: p.settings.surface }), { secs, round }));
    }, (round.end - audio.now() + 0.6) * 1000);
  });
}

function afterTake(p, les, bpm, m) {
  const st = readState(p, les.id), before = st.stars;
  st.plays++; st.lastTs = Date.now(); st.best = Math.max(st.best, m.score);
  // stars count only at the lesson's own tempo or faster
  if (bpm >= les.bpm - 4) st.stars = Math.max(st.stars, m.stars);
  const xp = Math.round(m.score / 10) + m.stars * 2; p.xp += xp;
  store.addRound(p, { ts: Date.now(), skill: les.id, bpm, score: m.score, weak: m.weak, kind: 'read', cnt: m.cnt, meanOff: m.meanOff, sd: m.sd });
  store.tallyWeak(p, m.weak);
  store.save();
  if (log) { log.rounds++; log.xp += xp; log.best = Math.max(log.best, m.score); log.seconds += m.secs; }
  if (m.stars >= 2) { audio.sfx('win'); if (m.stars === 3) confetti(70); } else if (m.stars === 0) audio.sfx('oops'); else audio.sfx('soft');
  const opened = before < PASS_STARS && st.stars >= PASS_STARS ? LESSONS[LESSONS.findIndex(l => l.id === les.id) + 1] : null;
  const praise = m.stars === 3 ? 'קראת כמו מתופף אמיתי!' : m.stars === 2 ? 'יפה מאוד!' : m.stars === 1 ? 'לא רע, יש התקדמות!' : 'זה בסדר, ככה לומדים לקרוא.';
  const w = m.weak[0], tip = w && TIPS[w] ? TIPS[w].say : '';
  const low = bpm < les.bpm - 4 ? `כדי לקבל כוכבים מנגנים לפחות ב-${les.bpm - 4}.` : '';
  return { m, xp, line: [praise, tip, low, opened ? `נפתח שיעור חדש: ${opened.title}.` : ''].filter(Boolean).join(' ') };
}

function resultHTML({ m, xp }) {
  const C = 2 * Math.PI * 52, col = m.score >= 75 ? 'var(--mint)' : m.score >= 60 ? 'var(--sun)' : 'var(--berry)';
  return `<div class="card col" id="lastResult">
    <div class="fb">
      <svg class="ring" viewBox="0 0 130 130" aria-label="ציון ${m.score}"><circle class="bg" cx="65" cy="65" r="52"/>
        <circle class="fg" id="ringFg" cx="65" cy="65" r="52" stroke="${col}" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 65 65)"/>
        <text x="65" y="74" text-anchor="middle" font-size="34">${m.score}</text></svg>
      <div class="col" style="gap:8px">
        <div>${starsHTML(m.stars)} <span class="chip" style="margin-inline-start:8px">+${xp} נק׳</span></div>
        <div class="jcounts"><div><b>${m.cnt.perfect}</b><span>מושלם</span></div><div><b>${m.cnt.good}</b><span>יופי</span></div>
          <div><b>${m.cnt.early}</b><span>מוקדם</span></div><div><b>${m.cnt.late}</b><span>מאוחר</span></div><div><b>${m.cnt.miss}</b><span>פספוס</span></div></div>
      </div>
    </div>
  </div>`;
}
