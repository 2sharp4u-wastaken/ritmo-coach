// Free practice: a metronome with a tempo picker, a practice timer, and the microphone (or kit) listening,
// so every stroke still lights up. Nothing is graded; the minutes count toward the daily goal.
import { audio } from './audio.js';
import * as store from './store.js';
import { render, coachHTML, say, $, $$, esc, keepAwake, confetti, stopSpeaking } from './ui.js';
import { calibrationFlow, ensureMic, applyCalib, micErrorHTML } from './calib.js';

import { BPM_MIN, BPM_MAX, TIMER_OPTS, clampBpm, ON_BEAT, tapTempo, fmtTime } from './tempo.js';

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
  const S = { running: false, t0: 0, played: 0, strokes: 0, onBeat: 0, beats: [], next: 0, beat: 0, sched: 0, raf: 0, taps: [], off: null, last: 0 };

  render(`
    <div class="sbar"><span class="grow"><b>⏱️ תרגול חופשי</b></span><button class="btn quiet" id="exit">סיום</button></div>
    ${coachHTML('מנגנים מה שרוצים. אני מקשיב ומראה כל מכה.')}
    <div class="stagecard fp">
      <div class="fpclock tnum" id="clock">${fp.minutes ? fmtTime(fp.minutes * 60) : '0:00'}</div>
      <div class="fpdrum" id="drum"><span class="tnum" id="strokes">0</span><small>מכות</small></div>
      <div class="fpbeats" id="beats" dir="ltr"><i></i><i></i><i></i><i></i></div>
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
      if (fp.click) audio.click(S.next, S.beat % 4 === 0);
      S.beats.push({ t: S.next, n: S.beat % 4 }); if (S.beats.length > 16) S.beats.shift();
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
    $('#clock').textContent = fp.minutes ? fmtTime(fp.minutes * 60 - el) : fmtTime(el);
    if (fp.minutes && el >= fp.minutes * 60) return finish(true);
    S.raf = requestAnimationFrame(tick);
  };
  const start = () => {
    S.running = true; S.t0 = audio.now(); S.next = S.t0 + 0.15; S.beat = 0; S.beats = []; S.strokes = 0; S.onBeat = 0;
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
      p.free.push({ ts: Date.now(), dur: Math.round(secs), bpm: fp.bpm, strokes: S.strokes, onBeat: fp.click ? S.onBeat : null });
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
    say(`${timerDone ? 'הזמן נגמר! ' : ''}ניגנת ${fmtTime(secs)}, ${S.strokes} מכות${pct != null ? `, ${pct} אחוז על הטיק` : ''}.`);
  };
  $('#go').onclick = () => S.running ? finish(false) : start();
  $('#exit').onclick = () => { if (S.running) stop(); stopSpeaking(); onExit(); };
}
