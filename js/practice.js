// Free practice: a metronome with a tempo picker, a practice timer, and the microphone (or kit) listening,
// so every stroke still lights up. Nothing is graded; the minutes count toward the daily goal.
import { audio } from './audio.js';
import * as store from './store.js';
import { render, coachHTML, say, $, $$, esc, keepAwake, confetti, stopSpeaking } from './ui.js';
import { calibrationFlow, ensureMic, applyCalib, micErrorHTML } from './calib.js';

import { BPM_MIN, BPM_MAX, TIMER_OPTS, clampBpm, ON_BEAT, tapTempo, fmtTime, GAP_OPTS, clickPlan } from './tempo.js';

async function prepareMic(p) {
  const r = await ensureMic(p);
  if (!r.ok) {
    render(`${coachHTML('')}<div class="card col">${micErrorHTML(r.reason)}<div class="row"><button class="btn" id="back">חזרה</button></div></div>`);
    say('אני צריך את המיקרופון כדי לשמוע אותך. בקש עזרה מאבא או אמא.');
    await new Promise(res => $('#back').onclick = res);
    return false;
  }
  if (!store.calib(p) && !await calibrationFlow(p)) return false;
  applyCalib(p);
  return true;
}

export async function freePractice(p, onExit) {
  await audio.init();
  if (!await prepareMic(p)) return onExit();
  const fp = p.settings.free || (p.settings.free = { bpm: 70, minutes: 5, click: true });
  // gap metronome: bars with the click, then silent bars; accent on beat 1; single beats muted
  if (!fp.gap) fp.gap = { on: 0, off: 0, accent: true, mute: [false, false, false, false] };
  const gp = fp.gap;
  const S = { running: false, t0: 0, played: 0, strokes: 0, onBeat: 0, beats: [], next: 0, beat: 0, sched: 0, raf: 0, taps: [], off: null, last: 0,
    silent: 0, silentOn: 0, silentOff: [] };
  const gapKey = () => `${gp.on}/${gp.off}`;

  render(`
    <div class="sbar"><span class="grow"><b>⏱️ תרגול חופשי</b></span><button class="btn quiet" id="exit">סיום</button></div>
    ${coachHTML('מנגנים מה שרוצים. אני מקשיב ומראה כל מכה.')}
    <div class="stagecard fp">
      <div class="fpclock tnum" id="clock">${fp.minutes ? fmtTime(fp.minutes * 60) : '0:00'}</div>
      <div class="fpdrum" id="drum"><span class="tnum" id="strokes">0</span><small>מכות</small></div>
      <div class="fpbeats" id="beats" dir="ltr">${[0, 1, 2, 3].map(n => `<i data-mute="${n}" class="${gp.mute[n] ? 'muted' : ''}" role="button" aria-label="השתקת פעמה ${n + 1}"></i>`).join('')}</div>
      <p class="center small" id="gapLbl">&nbsp;</p>
      <p class="center small" id="onbeat">&nbsp;</p>
    </div>
    <div class="card col">
      <div class="row fpbpm" dir="ltr">
        <button class="btn" id="minus" aria-label="לאט יותר">−</button>
        <div class="grow center"><b class="tnum" id="bpm">${fp.bpm}</b><small class="muted"> פעימות בדקה</small></div>
        <button class="btn" id="plus" aria-label="מהר יותר">+</button>
      </div>
      <input type="range" id="slider" min="${BPM_MIN}" max="${BPM_MAX}" step="1" value="${fp.bpm}" aria-label="מהירות" dir="ltr">
      <div class="row" style="justify-content:space-between">
        <label class="row small" style="gap:6px"><input type="checkbox" id="click" ${fp.click ? 'checked' : ''}> מטרונום</label>
        <button class="btn" id="tap">👆 הקשה לקצב</button>
      </div>
      <div class="row fpgap"><span class="small">שקט:</span>${GAP_OPTS.map(([a, b]) => `<button class="btn ${`${a}/${b}` === gapKey() ? 'sel' : ''}" data-gap="${a}/${b}">${b ? `${a} עם, ${b} בלי` : 'בלי'}</button>`).join('')}</div>
      <div class="row small" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
        <label class="row" style="gap:6px"><input type="checkbox" id="accent" ${gp.accent ? 'checked' : ''}> הדגשה על 1</label>
        <span class="muted">לחיצה על נקודה משתיקה פעמה</span>
      </div>
      <div class="row fptimer"><span class="small">טיימר:</span>${TIMER_OPTS.map(m => `<button class="btn ${m === fp.minutes ? 'sel' : ''}" data-min="${m}">${m ? m + ' דק׳' : 'בלי'}</button>`).join('')}</div>
    </div>
    <div class="row" style="justify-content:center"><button class="btn primary huge" id="go">התחל ▶</button></div>`);

  const setBpm = b => {
    fp.bpm = clampBpm(b); $('#bpm').textContent = fp.bpm; $('#slider').value = fp.bpm; store.save();
    // a tempo change while playing takes effect from the next beat
  };
  $('#minus').onclick = () => setBpm(fp.bpm - 2);
  $('#plus').onclick = () => setBpm(fp.bpm + 2);
  $('#slider').oninput = e => setBpm(+e.target.value);
  $('#click').onchange = e => { fp.click = e.target.checked; store.save(); };
  $('#tap').onclick = () => { const t = performance.now() / 1000; S.taps.push(t); S.taps = S.taps.slice(-8); const b = tapTempo(S.taps); if (b) setBpm(b); };
  $$('.fpgap [data-gap]').forEach(b => b.onclick = () => {
    [gp.on, gp.off] = b.dataset.gap.split('/').map(Number); store.save();
    $$('.fpgap [data-gap]').forEach(x => x.classList.toggle('sel', x === b));
  });
  $('#accent').onchange = e => { gp.accent = e.target.checked; store.save(); };
  $$('#beats [data-mute]').forEach(b => b.onclick = () => {
    const n = +b.dataset.mute; gp.mute[n] = !gp.mute[n]; store.save(); b.classList.toggle('muted', gp.mute[n]);
  });
  $$('.fptimer [data-min]').forEach(b => b.onclick = () => {
    fp.minutes = +b.dataset.min; store.save();
    $$('.fptimer [data-min]').forEach(x => x.classList.toggle('sel', x === b));
    if (!S.running) $('#clock').textContent = fp.minutes ? fmtTime(fp.minutes * 60) : '0:00';
  });

  const c = store.calib(p) || { latency: 0.08 };
  const latency = c.latency || 0;
  // metronome: schedule clicks a little ahead so they stay exact
  const schedule = () => {
    const now = audio.now();
    while (S.next < now + 0.25) {
      const plan = clickPlan(S.beat, gp);
      if (fp.click && plan.sound) audio.click(S.next, plan.strong);
      S.beats.push({ t: S.next, n: plan.n, silent: plan.silentBar }); if (S.beats.length > 16) S.beats.shift();
      S.beat++; S.next += 60 / fp.bpm;
    }
    // drop finished nodes so a long practice doesn't keep every click
    if (audio.scheduled.length > 400) audio.scheduled.splice(0, audio.scheduled.length - 100);
  };
  const flashDrum = () => { const d = $('#drum'); if (!d) return; d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit'); };
  const onStroke = o => {
    if (!S.running) return;
    S.strokes++; $('#strokes').textContent = S.strokes; flashDrum();
    if (!fp.click) return;
    const t = o.time - (o.midi ? 0 : latency);
    const near = S.beats.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a, S.beats[0] || { t: Infinity });
    const d = t - near.t;
    if (near.silent) { S.silent++; if (Math.abs(d) <= ON_BEAT) S.silentOn++; if (Math.abs(d) < 60 / fp.bpm / 4) S.silentOff.push(d); }
    const ob = $('#onbeat');
    if (Math.abs(d) <= ON_BEAT) { S.onBeat++; ob.textContent = 'בדיוק על הטיק ✓'; ob.className = 'center small ok'; }
    else if (Math.abs(d) < 60 / fp.bpm / 4) { ob.textContent = d < 0 ? 'קצת לפני הטיק' : 'קצת אחרי הטיק'; ob.className = 'center small'; }
    else ob.innerHTML = '&nbsp;';
  };
  const tick = () => {
    if (!S.running) return;
    const now = audio.now(), el = now - S.t0;
    const lit = [...S.beats].reverse().find(b => b.t <= now);
    $$('#beats i').forEach((e, i) => e.classList.toggle('on', !!lit && lit.n === i && now - lit.t < 0.15));
    const gl = $('#gapLbl'); if (gl && fp.click) { const sil = !!lit && lit.silent; gl.textContent = sil ? '🤫 שקט: תמשיך לבד באותו קצב' : gp.off ? '🔊 עם מטרונום' : ' '; gl.className = 'center small' + (sil ? ' gapsil' : ''); }
    $('#clock').textContent = fp.minutes ? fmtTime(fp.minutes * 60 - el) : fmtTime(el);
    if (fp.minutes && el >= fp.minutes * 60) return finish(true);
    S.raf = requestAnimationFrame(tick);
  };
  const start = () => {
    S.running = true; S.t0 = audio.now(); S.next = S.t0 + 0.15; S.beat = 0; S.beats = []; S.strokes = 0; S.onBeat = 0; S.silent = 0; S.silentOn = 0; S.silentOff = [];
    $('#strokes').textContent = '0'; $('#go').textContent = '⏹ עצור';
    applyCalib(p); audio.config({ refractory: 0.05, enabled: true });
    S.off = audio.onOnset(o => { if (o.midi && (o.drum === 'splash')) return; onStroke(o); });
    S.sched = setInterval(schedule, 25); schedule();
    document.body.dataset.awake = '1'; keepAwake(true);
    S.raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (!S.running) return 0;
    S.running = false; clearInterval(S.sched); cancelAnimationFrame(S.raf); S.off && S.off(); S.off = null;
    audio.stopAll(); document.body.dataset.awake = ''; keepAwake(false);
    const secs = Math.max(0, audio.now() - S.t0);
    // count the time only if something was played
    if (S.strokes >= 4) {
      store.addPracticeTime(p, secs);
      p.free = p.free || [];
      p.free.push({ ts: Date.now(), dur: Math.round(secs), bpm: fp.bpm, strokes: S.strokes, onBeat: fp.click ? S.onBeat : null,
        ...(fp.click && gp.off ? { gap: gapKey(), silent: S.silent, silentOn: S.silentOn } : {}) });
      if (p.free.length > 200) p.free.shift();
      store.save();
    }
    $('#go').textContent = 'התחל ▶';
    return secs;
  };
  const finish = (timerDone) => {
    const secs = stop();
    if (timerDone) { audio.sfx('win'); confetti(80); }
    const pct = fp.click && S.strokes ? Math.round(100 * S.onBeat / S.strokes) : null;
    // in the silent bars: did the tempo hold? the average early/late of the strokes says which way it drifted
    let gap = '';
    if (fp.click && gp.off && S.silent >= 4) {
      const sp = Math.round(100 * S.silentOn / S.silent), mean = S.silentOff.reduce((a, b) => a + b, 0) / (S.silentOff.length || 1);
      gap = ` בשקט: ${sp} אחוז על הטיק${Math.abs(mean) > 0.025 ? (mean < 0 ? ', ומיהרת קצת' : ', והאטת קצת') : ', והקצב החזיק'}.`;
    }
    say(`${timerDone ? 'הזמן נגמר! ' : ''}ניגנת ${fmtTime(secs)}, ${S.strokes} מכות${pct != null ? `, ${pct} אחוז על הטיק` : ''}.${gap}`);
  };
  $('#go').onclick = () => S.running ? finish(false) : start();
  $('#exit').onclick = () => { if (S.running) stop(); stopSpeaking(); onExit(); };
}
