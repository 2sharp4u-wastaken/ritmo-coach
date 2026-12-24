// Backing tracks by style: drums, bass and chords made in the app, played in a loop to practise with.
// Nothing is graded; time played counts toward the daily goal.
import { audio } from './audio.js';
import * as store from './store.js';
import { render, coachHTML, say, $, $$, esc, keepAwake, stopSpeaking } from './ui.js';
import { STYLES, STYLE_BY_ID, grooveRows, Player } from './backing.js';
import { COUNTS16 } from './lineardata.js';

export function stylesMenu(p, onExit) {
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">🎶 מוזיקת ליווי</h2></div>
    ${coachHTML('בוחרים סגנון, והמוזיקה מתנגנת בלופ. אפשר לנגן איתה את המקצב, או לכבות את התופים של הליווי ולהיות המתופף.')}
    <div class="stylelist">${STYLES.map(s => `<button class="stylecard" data-style="${s.id}"><span class="sic">${s.icon}</span><b>${esc(s.name)}</b><small class="tnum">${s.bpm[0]} פעימות בדקה</small></button>`).join('')}</div>`);
  say('איזה סגנון בא לך היום?');
  $('#back').onclick = () => { stopSpeaking(); onExit(); };
  $$('[data-style]').forEach(b => b.onclick = () => styleScreen(p, STYLE_BY_ID[b.dataset.style], onExit));
}

function gridHTML(rows) {
  return `<div class="bgrid s16" dir="ltr"><span></span>${COUNTS16.map((c, k) => `<b data-col="${k}">${c}</b>`).join('')}
    ${rows.map(r => `<span>${r.name}</span>${COUNTS16.map((_, k) => `<i class="${r.cls} ${r.on.includes(k) ? 'x' : ''}" data-col="${k}"></i>`).join('')}`).join('')}</div>`;
}

function styleScreen(p, st, onExit) {
  const set = p.settings.backing || (p.settings.backing = { drums: true, click: false, vol: 0.7 });
  const bpms = p.settings.styleBpm || (p.settings.styleBpm = {});
  let bpm = bpms[st.id] || st.bpm[0], player = null, raf = 0, startedAt = 0;
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="כל הסגנונות">→</button><h2 class="grow">${st.icon} ${esc(st.name)}</h2></div>
    ${coachHTML('')}
    <div class="stagecard">
      <div class="hwinfo"><span>המקצב שמנגנים</span><span class="tnum" id="barLbl"></span></div>
      ${gridHTML(grooveRows(st))}
      <div class="chordrow" dir="ltr">${st.prog.map((c, i) => `<span data-ch="${i}">${esc(c)}</span>`).join('')}</div>
    </div>
    <div class="card col">
      <div class="row" style="justify-content:center"><button class="btn" id="slower" aria-label="לאט יותר">🐢 −</button><span class="chip tnum" id="bpmLbl">🥁 ${bpm}</span><button class="btn" id="faster" aria-label="מהר יותר">+ 🐇</button></div>
      <div class="row small" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
        <label class="row" style="gap:6px"><input type="checkbox" id="drums" ${set.drums ? 'checked' : ''}> תופים בליווי</label>
        <label class="row" style="gap:6px"><input type="checkbox" id="click" ${set.click ? 'checked' : ''}> מטרונום</label>
      </div>
      <label class="row small" style="gap:8px">🔉<input type="range" id="vol" min="0.1" max="1" step="0.05" value="${set.vol}" style="flex:1" aria-label="עוצמת הליווי">🔊</label>
    </div>
    <div class="row" style="justify-content:center"><button class="btn" id="restart">⟲ מההתחלה</button><button class="btn primary huge" id="go">נגן ▶</button></div>`);
  say(st.swing ? 'בשאפל השמיניות מתנדנדות: ארוכה-קצרה, ארוכה-קצרה.' : `ליווי ${st.name}. כשמוכן, לוחצים נגן ומצטרפים.`);
  const make = () => new Player(audio, { bpm, bars: [st.prog.map(c => ({ style: st, chord: c }))].flat(), loop: true, drums: set.drums, click: set.click });
  const draw = () => {
    if (!player) return;
    const { bar, frac, el } = player.pos();
    if (el >= 0) {
      const step = Math.floor(frac * 16), ci = ((bar % st.prog.length) + st.prog.length) % st.prog.length;
      $$('.stagecard .bgrid [data-col]').forEach(e => e.classList.toggle('on', +e.dataset.col === step));
      $$('.chordrow [data-ch]').forEach(e => e.classList.toggle('on', +e.dataset.ch === ci));
      $('#barLbl').textContent = `תיבה ${bar + 1}`;
    }
    raf = requestAnimationFrame(draw);
  };
  const start = async () => {
    await audio.init(); audio.setMusicVolume(set.vol);
    player = make(); player.play(); startedAt = audio.now();
    $('#go').textContent = '⏹ עצור'; document.body.dataset.awake = '1'; keepAwake(true);
    draw();
  };
  const stop = () => {
    if (!player) return;
    player.stop(); cancelAnimationFrame(raf);
    const secs = audio.now() - startedAt;
    if (secs >= 20) { store.addPracticeTime(p, secs); store.markDay(p); store.save(); }
    player = null; $('#go').textContent = 'נגן ▶'; document.body.dataset.awake = ''; keepAwake(false);
    $$('.stagecard .bgrid [data-col].on, .chordrow .on').forEach(e => e.classList.remove('on'));
  };
  const restartIfPlaying = () => { if (player) { stop(); start(); } };
  const setBpm = v => { bpm = Math.max(st.bpm[1], Math.min(st.bpm[2], v)); bpms[st.id] = bpm; store.save(); $('#bpmLbl').textContent = `🥁 ${bpm}`; restartIfPlaying(); };
  $('#slower').onclick = () => setBpm(bpm - 4);
  $('#faster').onclick = () => setBpm(bpm + 4);
  $('#drums').onchange = e => { set.drums = e.target.checked; store.save(); if (player) player.drums = set.drums; };
  $('#click').onchange = e => { set.click = e.target.checked; store.save(); if (player) player.click = set.click; };
  $('#vol').oninput = e => { set.vol = +e.target.value; store.save(); if (audio.ctx) audio.setMusicVolume(set.vol); };
  $('#go').onclick = () => player ? stop() : start();
  $('#restart').onclick = () => { stop(); start(); };
  $('#back').onclick = () => { stop(); stopSpeaking(); stylesMenu(p, onExit); };
}
