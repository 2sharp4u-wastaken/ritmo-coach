// Rudiment library and practice screen. The data and the tier rules are in rudlib.js.
// A take is graded like a coach lesson: falling notes on the highway, the notation bar lights the current note,
// the microphone (or an electronic kit) judges every stroke.
import { audio } from './audio.js';
import { Grader, TIPS, testPassed } from './grader.js';
import { SPEEDUP_SCORE } from './coach.js';
import { BELTS } from './curriculum.js';
import { notationSVG, markNote } from './notation.js';
import { Highway } from './highway.js';
import * as store from './store.js';
import { render, coachHTML, say, mood, $, $$, esc, confetti, keepAwake, starsHTML, stopSpeaking, toast } from './ui.js';
import { calibrationFlow, ensureMic, applyCalib, micErrorHTML } from './calib.js';
import { kitSplit } from './session.js';
import { CATS, TIERS, RUDIMENTS, RUD_BY_ID, parseCycle, hasGrace, rudBar, rudRound, cleanReps, blankState, isLearned, tierOpen, startBpm, tierEarned, filterRuds } from './rudlib.js';

const open = (p, st, i) => !!p.settings.openAll || tierOpen(st, i);
const COUNT_IN = 4, STEP = 4, MIN_BPM = 36, MAX_BPM = 160, REPS = [4, 8];
// a kit sends each grace note as its own hit; hits this close after the last one are the same flam or drag
const KIT_MERGE = 0.06;

export function rudState(p, id) {
  p.rud = p.rud || {};
  if (!p.rud[id]) p.rud[id] = blankState();
  return p.rud[id];
}
export const rudStars = p => RUDIMENTS.reduce((a, r) => a + rudState(p, r.id).tier, 0);
export const rudLearned = p => RUDIMENTS.filter(r => isLearned(rudState(p, r.id))).length;

const tierChip = (i, on, open = true) => { const b = BELTS[TIERS[i].belt];
  return `<span class="tierchip ${on ? 'on' : ''} ${open ? '' : 'lock'}" style="--b:${b.color};--bi:${b.ink}" title="${TIERS[i].name}"></span>`; };
const tiersHTML = st => `<span class="tiers">${[0, 1, 2].map(i => tierChip(i, st.tier > i)).join('')}</span>`;
// sticking for lists: grace notes small, accents with a mark, a space between beats
export function stickingHTML(r) {
  return parseCycle(r.cycle).map((s, k) => (k && k % r.sub === 0 ? '<i class="sp"></i>' : '') +
    (s ? `<b class="${s.acc ? 'acc' : ''}">${s.graceN ? `<small>${s.grace.repeat(s.graceN)}</small>` : ''}${s.hand}</b>` : '<b class="rest">·</b>')).join('');
}

// ---------- library ----------
const F = { cat: 'all', learned: 'all' };
// one history entry per visit to the library, written on the way out
let log = null;
export function rudMenu(p, onExit) {
  if (!log) log = { ts: Date.now(), rounds: 0, xp: 0, best: 0, seconds: 0 };
  const list = filterRuds(RUDIMENTS, F, id => rudState(p, id));
  const learned = rudLearned(p);
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">🎯 רודימנטים</h2><span class="chip">✓ ${learned} / ${RUDIMENTS.length}</span></div>
    ${coachHTML('')}
    <p class="muted small">רודימנטים הם התרגילים הקבועים של מתופפים: גלגולים, פרדידלים, פלאמים ודראגים. לכל אחד שלושה פסים לפי מהירות: צהוב, ירוק ושחור. עוברים פס בנגינה נקייה במהירות שלו, ואז נפתח הבא.</p>
    <div class="filters">
      <div class="seg" id="fcat"><button data-cat="all" class="${F.cat === 'all' ? 'on' : ''}">הכל</button>${CATS.map(c => `<button data-cat="${c.id}" class="${F.cat === c.id ? 'on' : ''}">${c.icon} ${c.name}</button>`).join('')}</div>
      <div class="seg" id="flearn">${[['all', 'כולם'], ['no', 'עוד לא למדתי'], ['yes', 'למדתי ✓']].map(([v, t]) => `<button data-l="${v}" class="${F.learned === v ? 'on' : ''}">${t}</button>`).join('')}</div>
    </div>
    <div class="rudlist">${list.length ? list.map(r => { const st = rudState(p, r.id), c = CATS.find(x => x.id === r.cat);
      return `<button class="rudcard ${isLearned(st) ? 'learned' : ''}" data-rud="${r.id}">
        <span class="rhead"><span class="rcat">${c.icon}</span><b class="grow">${esc(r.name)}</b>${isLearned(st) ? '<span class="rok">✓</span>' : ''}</span>
        <span class="rstick" dir="ltr">${stickingHTML(r)}</span>
        <span class="rmeta">${tiersHTML(st)}<small class="tnum">${st.plays ? `🥁 ${st.bpm || startBpm(r, st)}` : 'חדש'}</small></span></button>`; }).join('')
      : '<p class="muted center">אין רודימנטים שמתאימים לסינון הזה.</p>'}</div>`);
  const next = RUDIMENTS.find(r => !isLearned(rudState(p, r.id)));
  say(learned === 0 ? 'בוא נכיר רודימנטים! הכי טוב להתחיל מסינגל סטרוק.' : next ? `למדת ${learned} רודימנטים. אולי ננסה עכשיו ${next.name}?` : 'למדת את כל הרודימנטים! עכשיו מנסים להגיע לפס השחור בכולם.');
  $('#back').onclick = () => {
    stopSpeaking();
    if (log.rounds) store.finishSession(p, { ts: log.ts, dur: Math.round(log.seconds), rounds: log.rounds, xp: log.xp, best: log.best, events: [], rud: true });
    log = null; onExit();
  };
  $$('#fcat [data-cat]').forEach(b => b.onclick = () => { F.cat = b.dataset.cat; rudMenu(p, onExit); });
  $$('#flearn [data-l]').forEach(b => b.onclick = () => { F.learned = b.dataset.l; rudMenu(p, onExit); });
  $$('[data-rud]').forEach(b => b.onclick = () => rudScreen(p, RUD_BY_ID[b.dataset.rud], onExit));
}

// ---------- one rudiment ----------
function rudScreen(p, r, onExit, result = null) {
  const st = rudState(p, r.id);
  let bpm = st.bpm || startBpm(r, st);
  const reps = p.settings.rudReps || 4, cat = CATS.find(x => x.id === r.cat);
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="כל הרודימנטים">→</button><h2 class="grow">${cat.icon} ${esc(r.name)}</h2>${tiersHTML(st)}</div>
    ${coachHTML('')}
    <div class="stagecard">
      <div class="hwinfo"><span>${esc(cat.name)}</span><span class="tnum">${st.best ? `הכי טוב: ${st.best}` : ''}</span></div>
      <div class="notation" id="rudNtn">${notationSVG(rudBar(r))}</div>
      <canvas class="hw" id="hw"></canvas>
      <p class="lookhint">${esc(r.how)}${hasGrace(r) ? ' על פד או כרית אני שומע את הפלאם או הדראג כמכה אחת, אז שימו לב שהמכה הקטנה באמת קטנה.' : ''}</p>
      <div class="repctr tnum" id="repctr" hidden></div>
    </div>
    ${result ? resultHTML(r, result) : ''}
    <div class="card col" id="opts">
      <div class="row tierrow">${[0, 1, 2].map(i => { const isOpen = open(p, st, i), b = BELTS[TIERS[i].belt];
        return `<button class="btn tierbtn ${st.tier > i ? 'done' : ''}" data-tier="${i}" ${isOpen ? '' : 'disabled'} style="--b:${b.color};--bi:${b.ink}"><i></i>${TIERS[i].name}<small class="tnum">${isOpen ? r.tiers[i] : '🔒'}</small></button>`; }).join('')}</div>
      <div class="row" style="justify-content:center"><button class="btn" id="slower" aria-label="לאט יותר">🐢 −</button><span class="chip tnum" id="bpmLbl">🥁 ${bpm}</span><button class="btn" id="faster" aria-label="מהר יותר">+ 🐇</button></div>
      <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
        <span class="row small" style="gap:6px">חזרות:${REPS.map(n => `<button class="btn sm ${n === reps ? 'sel' : ''}" data-reps="${n}">${n}</button>`).join('')}</span>
        <button class="btn sm" id="learned" aria-pressed="${isLearned(st)}">${isLearned(st) ? '✓ למדתי' : 'לסמן שלמדתי'}</button>
      </div>
    </div>
    <div class="row" style="justify-content:center" id="ctl"><button class="btn" id="listen">🔊 להקשיב</button><button class="btn primary huge" id="play">${result ? 'עוד פעם' : 'לנגן!'}</button></div>`);
  const hw = new Highway($('#hw'), { onPos: (pos, k) => markNote($('#rudNtn'), k < 0 ? -1 : k) });
  hw.setRound(rudRound(r, bpm, reps, audio.now() + 99, COUNT_IN)); hw.start();
  if (result) requestAnimationFrame(() => { const f = $('#ringFg'); if (f) f.style.strokeDashoffset = 2 * Math.PI * 52 * (1 - result.m.score / 100); });
  const setBpm = v => { bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, v)); st.bpm = bpm; store.save(); $('#bpmLbl').textContent = `🥁 ${bpm}`; };
  $('#slower').onclick = () => setBpm(bpm - STEP);
  $('#faster').onclick = () => setBpm(bpm + STEP);
  $$('[data-tier]').forEach(b => b.onclick = () => setBpm(r.tiers[+b.dataset.tier]));
  $$('[data-reps]').forEach(b => b.onclick = () => { p.settings.rudReps = +b.dataset.reps; store.save(); hw.destroy(); rudScreen(p, r, onExit, result); });
  $('#learned').onclick = () => {
    st.learned = !st.learned; store.save();
    const on = isLearned(st), b = $('#learned');
    b.textContent = on ? '✓ למדתי' : 'לסמן שלמדתי'; b.setAttribute('aria-pressed', on);
    if (!on && st.tier >= 1) toast('עברת כבר פס, אז הוא נשאר מסומן כנלמד');
  };
  $('#back').onclick = () => { hw.destroy(); audio.stopAll(); stopSpeaking(); rudMenu(p, onExit); };
  const lock = on => $$('#opts button, #back, #listen, #play').forEach(b => b.disabled = on || (b.dataset.tier && !open(p, st, +b.dataset.tier)));
  $('#listen').onclick = async () => {
    await audio.init(); stopSpeaking(); lock(true);
    await take(p, r, bpm, 1, hw, { demo: true });
    hw.destroy(); rudScreen(p, r, onExit, result);
  };
  $('#play').onclick = async () => {
    lock(true); await audio.init(); stopSpeaking();
    const hadCalib = !!store.calib(p);
    if (!await prepareMic(p) || !hadCalib) { hw.destroy(); return rudScreen(p, r, onExit); } // calibration replaced the screen
    const m = await take(p, r, bpm, reps, hw, {});
    hw.destroy();
    if (!m) return rudScreen(p, r, onExit, result);
    rudScreen(p, r, onExit, afterTake(p, r, bpm, reps, m));
  };
  if (result) say(result.line, { mood: result.m.stars >= 2 ? 'cheer' : null }).then(() => mood(null));
  else say(st.plays ? `ממשיכים עם ${r.name}. מוכן?` : `${r.name}. קודם תקשיב איך זה נשמע, ואז תנגן.`);
}

async function prepareMic(p) {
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

// One take (or, with demo, one bar played for the child to hear). Resolves with the grader's metrics, or null if stopped.
function take(p, r, bpm, reps, hw, { demo = false }) {
  return new Promise(resolve => {
    const c = store.calib(p) || { latency: 0.08, bleed: 0 };
    applyCalib(p);
    const t0 = audio.now() + 0.5 + COUNT_IN * 60 / bpm;
    const round = rudRound(r, bpm, reps, t0, COUNT_IN);
    audio.config({ refractory: Math.max(0.035, round.iv * 0.45), enabled: !demo });
    round.clicks.forEach(k => audio.click(k.t, k.strong));
    if (demo) round.notes.forEach(n => {
      const at = n.t + (n.grace ? (n.grace === 1 ? 0.025 : 0.045) : 0);
      for (let g = n.grace; g > 0; g--) audio.guide(at - g * 0.022, n.hand === 'R' ? 'L' : 'R', false);
      audio.guide(at, n.hand, n.acc);
    });
    hw.setRound(round, { demo });
    if (window.__ritmo && window.__ritmo.onRound && !demo) window.__ritmo.onRound(round);
    const ctr = $('#repctr'); if (ctr && !demo) ctr.hidden = false;
    const g = new Grader(round, { latency: c.latency, bleed: p.settings.headphones ? 0 : c.bleed, hitLevel: c.hitLevel || 0 });
    const grace = hasGrace(r), split = kitSplit(p) && !grace, tH = store.tomHand(p), sH = tH === 'R' ? 'L' : 'R';
    let lastKit = -1;
    const offOn = demo ? () => {} : audio.onOnset(o => {
      if (o.midi) {
        if (o.drum === 'kick' || o.drum === 'pedal' || o.drum === 'splash') return;
        if (grace && o.time - lastKit < KIT_MERGE) return;
        lastKit = o.time;
        if (split) o = { ...o, hand: o.drum === 'snare' || o.drum === 'hat' ? sH : o.drum === 'tom' || o.drum === 'ride' || o.drum === 'crash' ? tH : null };
      }
      const res = g.onset(o); if (!res) return;
      if (res.wrongHand) hw.judge({ hand: o.hand }, 'wrong'); else if (res.extra) hw.judge(null, 'extra'); else hw.judge(res.note, res.judgement);
    });
    const missT = demo ? 0 : setInterval(() => g.missesUntil(audio.now()).forEach(n => hw.judge(n, 'miss')), 80);
    const outLat = (audio.ctx.outputLatency || audio.ctx.baseLatency) || 0;
    let raf = 0;
    const drawCtr = () => {
      const now = audio.now() - outLat;
      if (ctr && !demo) ctr.textContent = now < t0 ? 'מתכוננים…' : `חזרה ${Math.min(reps, Math.floor((now - t0) / (round.slotsPerBar * round.iv)) + 1)} מתוך ${reps}`;
      raf = requestAnimationFrame(drawCtr);
    };
    drawCtr();
    document.body.dataset.awake = '1'; keepAwake(true);
    $('#ctl').innerHTML = `<span class="chip tnum">🥁 ${bpm}</span><button class="btn" id="stop">⏹ עצור</button>`;
    let finished = false;
    const done = val => {
      if (finished) return; finished = true;
      cancelAnimationFrame(raf); offOn(); clearInterval(missT); clearTimeout(endT); audio.config({ enabled: true });
      document.body.dataset.awake = ''; keepAwake(false); markNote($('#rudNtn'), -1);
      resolve(val);
    };
    $('#stop').onclick = () => { audio.stopAll(); done(null); };
    const endT = setTimeout(() => {
      if (demo) return done({ demo: true });
      const secs = round.end - (t0 - COUNT_IN * 60 / bpm);
      store.addPracticeTime(p, secs);
      const m = Object.assign(g.finalize({ surface: p.settings.surface }), { secs, clean: cleanReps(round), reps });
      done(m);
    }, (round.end - audio.now() + 0.6) * 1000);
  });
}

function afterTake(p, r, bpm, reps, m) {
  const st = rudState(p, r.id), before = st.tier;
  const passed = m.score >= 80 && testPassed(m);
  st.plays++; st.lastTs = Date.now(); st.best = Math.max(st.best, m.score);
  st.tier = tierEarned(r, st, bpm, m, passed);
  let decision = null;
  if (m.score >= SPEEDUP_SCORE && passed && bpm < r.tiers[2] + 12) { st.bpm = bpm + STEP; decision = 'faster'; }
  else if (m.score < 55 && bpm > MIN_BPM) { st.bpm = bpm - STEP; decision = 'slower'; }
  else st.bpm = bpm;
  const xp = Math.round(m.score / 10) + m.stars * 2 + (st.tier > before ? 10 : 0); p.xp += xp;
  store.addRound(p, { ts: Date.now(), skill: r.id, bpm, score: m.score, weak: m.weak, kind: 'rud', cnt: m.cnt, meanOff: m.meanOff, sd: m.sd, dyn: m.dyn });
  store.tallyWeak(p, m.weak);
  if (log) { log.rounds++; log.xp += xp; log.best = Math.max(log.best, m.score); log.seconds += m.secs; }
  store.save();
  const won = st.tier > before ? TIERS[st.tier - 1].name : null;
  if (won) { audio.sfx('big'); confetti(90); } else if (m.stars >= 2) audio.sfx('win'); else if (m.stars === 0) audio.sfx('oops'); else audio.sfx('soft');
  const praise = won ? `כל הכבוד! קיבלת ${won} ב${r.name}!` : m.stars === 3 ? 'נקי מאוד!' : m.stars === 2 ? 'יפה מאוד!' : m.stars === 1 ? 'לא רע, יש התקדמות!' : 'זה בסדר, ככה לומדים.';
  const w = m.weak[0], tip = w && TIPS[w] ? TIPS[w].say : '';
  const nextTier = st.tier < 3 && !won && bpm >= r.tiers[st.tier] && !passed ? `כדי לקבל ${TIERS[st.tier].name} צריך ציון 80 בלי בעיה גדולה אחת.` : '';
  return { m, xp, decision, won, nextBpm: st.bpm, line: [praise, tip, nextTier].filter(Boolean).join(' ') };
}

function resultHTML(r, { m, xp, decision, won, nextBpm }) {
  const C = 2 * Math.PI * 52, col = m.score >= 75 ? 'var(--mint)' : m.score >= 60 ? 'var(--sun)' : 'var(--berry)';
  return `<div class="card col" id="lastResult">
    <div class="fb">
      <svg class="ring" viewBox="0 0 130 130" aria-label="ציון ${m.score}"><circle class="bg" cx="65" cy="65" r="52"/>
        <circle class="fg" id="ringFg" cx="65" cy="65" r="52" stroke="${col}" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 65 65)"/>
        <text x="65" y="74" text-anchor="middle" font-size="34">${m.score}</text></svg>
      <div class="col" style="gap:8px">
        <div>${starsHTML(m.stars)} <span class="chip" style="margin-inline-start:8px">+${xp} נק׳</span></div>
        <div class="jcounts"><div><b>${m.clean}/${m.reps}</b><span>חזרות נקיות</span></div><div><b>${m.cnt.perfect + m.cnt.good}</b><span>בזמן</span></div>
          <div><b>${m.cnt.early + m.cnt.late}</b><span>לא מדויק</span></div><div><b>${m.cnt.miss}</b><span>פספוס</span></div></div>
      </div>
    </div>
    ${won ? `<div class="decision">🏅 ${won}!</div>` : ''}
    ${decision === 'faster' ? `<div class="decision">🐇 בפעם הבאה קצת יותר מהר: ${nextBpm}</div>` : decision === 'slower' ? `<div class="decision">🐢 נוריד קצת מהירות: ${nextBpm}</div>` : ''}
  </div>`;
}
