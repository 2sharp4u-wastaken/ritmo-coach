// Two tools next to the song list:
//  - the chart editor: write a song as sections (bars, chords, groove, fill), kept on this device, shared by file
//  - play along with your own audio file: the file stays on the device and is only played, never uploaded
import { audio } from './audio.js';
import * as store from './store.js';
import { render, coachHTML, say, $, $$, esc, toast, keepAwake, stopSpeaking, confirmBox } from './ui.js';
import { btSlotHTML, fillBtSlot } from './calib.js';
import { STYLES, STYLE_BY_ID } from './backing.js';
import { GROOVES, FILLS, SONGS, validateSong, rowList, songBars, chartPos, onsetEnvelope, findSync } from './songs.js';
import { tapTempo } from './tempo.js';
import { COUNTS16 } from './lineardata.js';

export const GROOVE_HE = { quarters: 'רבעים (הכי קל)', beat8: 'מקצב רוק בשמיניות', beat8b: 'רוק עם בס נוסף', chorus: 'פזמון על הרייד', disco: 'דיסקו', shuffle: 'שאפל', bossa: 'בוסה נובה', reggae: 'רגאיי', intro: 'פתיחה: היי-האט ובס', rest: 'שקט: בלי תופים' };
export const FILL_HE = { '': 'בלי פיל', end2: 'שתי מכות סנר בסוף', snare4: 'סנר בשתי הפעמות האחרונות', toms: 'סנר וטומים', roll16: 'שש-עשרה בסוף', stop: 'עצירה על קראש' };

const blank = () => ({ id: 'my' + Date.now().toString(36), title: '', credit: 'שיר שכתבנו בבית', style: 'rock', bpm: 96, level: 1,
  sections: [{ name: 'בית', bars: 4, chords: ['C', 'G', 'Am', 'F'], groove: 'beat8', fill: 'end2', crash: true }] });

export function songEditor(p, back, song = null) {
  const s = song ? JSON.parse(JSON.stringify(song)) : blank(), isNew = !song;
  const draw = () => {
    render(`
      <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">✏️ ${isNew ? 'שיר חדש' : 'עריכת שיר'}</h2></div>
      <div class="card col">
        <label class="col small">שם השיר<input class="field" id="title" value="${esc(s.title)}" placeholder="למשל: השיר של זוהר"></label>
        <div class="row" style="gap:10px;flex-wrap:wrap">
          <label class="col small grow">סגנון הליווי<select class="field" id="style">${STYLES.map(x => `<option value="${x.id}" ${x.id === s.style ? 'selected' : ''}>${x.icon} ${esc(x.name)}</option>`).join('')}</select></label>
          <label class="col small">מהירות<input class="field tnum" id="bpm" type="number" min="50" max="180" value="${s.bpm}" style="width:90px"></label>
          <label class="col small">רמה<select class="field" id="level">${[1, 2, 3].map(l => `<option value="${l}" ${l === s.level ? 'selected' : ''}>${'🥁'.repeat(l)}</option>`).join('')}</select></label>
        </div>
      </div>
      <h3>חלקים</h3>
      ${s.sections.map((x, i) => `<div class="card col secedit" data-i="${i}">
        <div class="row" style="gap:8px"><input class="field grow" data-f="name" value="${esc(x.name)}" aria-label="שם החלק">
          <label class="row small" style="gap:4px">תיבות<input class="field tnum" data-f="bars" type="number" min="1" max="32" value="${x.bars}" style="width:70px"></label></div>
        <label class="col small">אקורדים, אחד לכל תיבה (חוזרים על עצמם)<input class="field" data-f="chords" dir="ltr" value="${esc(x.chords.join(' '))}" placeholder="C G Am F"></label>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <label class="col small grow">מה המתופף מנגן<select class="field" data-f="groove">${x.part ? `<option value="custom" ${x.groove === 'custom' ? 'selected' : ''}>✏️ המקצב שכתבתם</option>` : ''}${Object.keys(GROOVES).map(g => `<option value="${g}" ${g === x.groove ? 'selected' : ''}>${GROOVE_HE[g] || g}</option>`).join('')}</select></label>
          <label class="col small grow">בתיבה האחרונה<select class="field" data-f="fill">${Object.keys(FILL_HE).map(f => `<option value="${f}" ${f === (x.fill || '') ? 'selected' : ''}>${FILL_HE[f]}</option>`).join('')}</select></label>
        </div>
        <div class="row" style="justify-content:space-between"><label class="row small" style="gap:6px"><input type="checkbox" data-f="crash" ${x.crash ? 'checked' : ''}> מתחיל בקראש</label>
          <span class="row" style="gap:6px"><button class="btn sm" data-mv="-1" aria-label="למעלה">↑</button><button class="btn sm" data-mv="1" aria-label="למטה">↓</button><button class="btn sm" data-del aria-label="מחיקת החלק">✕</button></span></div>
      </div>`).join('')}
      <div class="row"><button class="btn" id="addSec">➕ חלק</button><button class="btn" id="dupSec">⧉ עוד פעם החלק האחרון</button></div>
      <p class="small err" id="errs" hidden></p>
      <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">
        ${isNew ? '' : '<button class="btn quiet" id="delSong">מחיקת השיר</button>'}
        <button class="btn primary huge" id="save">שמירה</button></div>`);
    const read = () => {
      s.title = $('#title').value.trim(); s.style = $('#style').value; s.bpm = Math.round(+$('#bpm').value || 96); s.level = +$('#level').value;
      $$('.secedit').forEach(el => { const x = s.sections[+el.dataset.i], f = k => el.querySelector(`[data-f="${k}"]`);
        x.name = f('name').value.trim() || 'חלק'; x.bars = Math.max(1, Math.min(32, Math.round(+f('bars').value || 1)));
        x.chords = f('chords').value.trim().split(/\s+/).filter(Boolean); x.groove = f('groove').value; x.fill = f('fill').value || undefined; x.crash = f('crash').checked; });
    };
    $('#back').onclick = () => back();
    $('#addSec').onclick = () => { read(); s.sections.push({ name: 'פזמון', bars: 4, chords: ['F', 'G', 'C', 'Am'], groove: 'chorus', fill: 'toms', crash: true }); draw(); };
    $('#dupSec').onclick = () => { read(); s.sections.push(JSON.parse(JSON.stringify(s.sections[s.sections.length - 1]))); draw(); };
    $$('[data-mv]').forEach(b => b.onclick = () => { read(); const i = +b.closest('.secedit').dataset.i, j = i + +b.dataset.mv; if (j < 0 || j >= s.sections.length) return; [s.sections[i], s.sections[j]] = [s.sections[j], s.sections[i]]; draw(); });
    $$('[data-del]').forEach(b => b.onclick = () => { read(); if (s.sections.length === 1) return toast('בשיר צריך לפחות חלק אחד'); s.sections.splice(+b.closest('.secedit').dataset.i, 1); draw(); });
    if ($('#delSong')) $('#delSong').onclick = async () => { if (!await confirmBox(`למחוק את "${s.title}"?`, 'מחיקה')) return; store.setCustomSongs(store.customSongs().filter(x => x.id !== s.id)); toast('השיר נמחק'); back(); };
    $('#save').onclick = () => {
      read();
      const errs = validateSong(s);
      if (errs.length) { const e = $('#errs'); e.hidden = false; e.textContent = errs.join(' · '); return; }
      const list = store.customSongs().filter(x => x.id !== s.id); list.push(s); store.setCustomSongs(list);
      toast('השיר נשמר 🎵'); back();
    };
  };
  draw();
  say(isNew ? 'כותבים שיר: לכל חלק בוחרים כמה תיבות, אקורדים ומה המתופף מנגן.' : '');
}

// file sharing for written songs: one JSON file with all of them
export function exportSongs() {
  const blob = new Blob([JSON.stringify({ ritmoSongs: 1, songs: store.customSongs() }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ritmo-songs-${store.dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function importSongs(file) {
  const data = JSON.parse(await file.text()), list = Array.isArray(data) ? data : data.songs;
  if (!Array.isArray(list)) throw new Error('no songs');
  const ok = list.filter(x => x && x.id && !validateSong(x).length).map(x => ({ ...x, id: String(x.id).startsWith('my') ? x.id : 'my' + x.id, melody: undefined }));
  const mine = store.customSongs().filter(x => !ok.some(y => y.id === x.id));
  store.setCustomSongs([...mine, ...ok]);
  return ok.length;
}

// ---------- your own audio file ----------
// The file plays as it is. Under it either one groove loops, or a song chart (built-in or written here) scrolls bar by bar,
// lined up by the song's tempo and the moment of its first beat in the file (kept per chart).
const CHART_W = 176;
function chartLane(bars) {
  return bars.map((b, i) => `<div class="sngbar${b.fill ? ' fill' : ''}${b.first ? ' first' : ''}" data-b="${i}" style="width:${CHART_W}px">
    <div class="shead">${b.first ? `<b>${esc(b.name)}</b>` : '<b></b>'}<small class="tnum">${i + 1}</small></div>
    <div class="sgrid">${rowList(b.rows).map(r => Array.from({ length: 16 }, (_, k) => `<i class="${r.cls}${r.on.includes(k) ? ' x' : ''}" data-col="${k}"></i>`).join('')).join('')}</div>
  </div>`).join('');
}
// opts.buf/name: a file already loaded (coming back from a scored play); opts.play(song, rec): open the scored play
export async function ownFile(p, back, opts = {}) {
  const set = p.settings.ownFile || (p.settings.ownFile = { bpm: 100, offset: 0, groove: 'beat8', click: true });
  set.offsets = set.offsets || {}; set.bpms = set.bpms || {}; if (set.chart === undefined) set.chart = '';
  const charts = [...SONGS, ...store.customSongs()];
  if (set.chart && !charts.some(s => s.id === set.chart)) set.chart = '';
  let buf = opts.buf || null, name = opts.name || '', src = null, startT = 0, timer = 0, raf = 0, taps = [], chart = null, bars = [];
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">🎧 לנגן עם שיר משלי</h2></div>
    ${coachHTML('בוחרים שיר מהמכשיר, ומנגנים איתו. הקובץ נשאר רק במכשיר הזה, ריתמו רק מנגן אותו.')}
    <div class="card col">
      <label class="btn" for="file">📂 בחירת קובץ שמע</label><input type="file" id="file" accept="audio/*" hidden>
      <p class="small" id="fname">עוד לא נבחר קובץ.</p>
      ${btSlotHTML()}
      <label class="col small">מה להציג<select class="field" id="chart"><option value="">מקצב אחד שחוזר</option>${charts.map(s => `<option value="${esc(s.id)}" ${s.id === set.chart ? 'selected' : ''}>🎼 ${esc(s.title)}</option>`).join('')}</select></label>
      <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label class="col small">מהירות השיר<input class="field tnum" id="bpm" type="number" min="40" max="220" step="0.01" value="${set.bpm}" style="width:90px"></label>
        <button class="btn" id="tap">👆 הקשה לקצב</button>
        <label class="col small grow">הפעמה הראשונה אחרי (שניות)<input type="range" id="offset" min="0" max="60" step="0.05" value="${set.offset}" aria-label="תחילת הפעמה הראשונה"><span class="tnum" id="offLbl">${set.offset.toFixed(2)}</span></label>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap" id="fine"><button class="btn sm" data-nudge="-0.1">‎-0.1</button><button class="btn sm" data-nudge="-0.02">‎-0.02</button><button class="btn sm" data-nudge="0.02">‎+0.02</button><button class="btn sm" data-nudge="0.1">‎+0.1</button>
        <button class="btn sm" id="mark" disabled>🎯 עכשיו הפעמה הראשונה</button><button class="btn sm" id="auto" disabled>🪄 סנכרון אוטומטי</button></div>
      <button class="btn primary" id="score" hidden>⭐ לנגן עם השיר ולקבל ציון</button>
      <p class="small" id="syncLbl" hidden></p>
      <p class="small muted" id="chartTip" hidden>בוחרים קובץ ואת התווים של אותו שיר, וריתמו מוצא לבד את המהירות ואת הפעמה הראשונה. אם התווים קצת לפני או אחרי השיר, מתקנים עם הכפתורים. ריתמו זוכר את זה לכל שיר.</p>
      <label class="col small" id="grooveRow">מקצב להציג<select class="field" id="groove">${Object.keys(GROOVES).map(g => `<option value="${g}" ${g === set.groove ? 'selected' : ''}>${GROOVE_HE[g] || g}</option>`).join('')}</select></label>
      <label class="row small" style="gap:6px"><input type="checkbox" id="click" ${set.click ? 'checked' : ''}> מטרונום עם השיר</label>
    </div>
    <div class="stagecard"><div id="ogrid"></div><div class="lane" id="olane" dir="ltr" hidden><div class="laneIn" id="olaneIn"></div></div>
      <div class="fpbeats" id="beats" dir="ltr" style="justify-content:center"><i></i><i></i><i></i><i></i></div></div>
    <div class="row" style="justify-content:center"><button class="btn primary huge" id="go" disabled>נגן ▶</button></div>`);
  fillBtSlot();
  const grid = () => { const rows = rowList(GROOVES[set.groove]);
    $('#ogrid').innerHTML = `<div class="bgrid s16" dir="ltr"><span></span>${COUNTS16.map((c, k) => `<b data-col="${k}">${c}</b>`).join('')}${rows.map(r => `<span>${r.name}</span>${COUNTS16.map((_, k) => `<i class="${r.cls} ${r.on.includes(k) ? 'x' : ''}" data-col="${k}"></i>`).join('')}`).join('')}</div>`; };
  const key = () => chart.id + (name ? '|' + name : '');
  const setOffset = v => { set.offset = Math.max(0, Math.min(60, Math.round(v * 100) / 100)); if (chart) set.offsets[key()] = set.offset;
    $('#offset').value = set.offset; $('#offLbl').textContent = set.offset.toFixed(2); store.save(); };
  let curBar = -1;
  const placeChart = (bar, frac) => {
    const lane = $('#olane'), h = $('#ohead'); if (!lane || !h) return;
    const x = 20 + (bar + frac) * CHART_W;
    h.style.transform = `translateX(${x}px)`;
    lane.scrollLeft = Math.max(0, x - lane.clientWidth * 0.3);
    if (bar !== curBar) { $$('#olaneIn .sngbar.now').forEach(e => e.classList.remove('now')); const c = document.querySelector(`#olaneIn .sngbar[data-b="${bar}"]`); if (c) c.classList.add('now'); curBar = bar; }
  };
  const showChart = () => {
    chart = set.chart ? charts.find(s => s.id === set.chart) : null;
    $('#ogrid').hidden = !!chart; $('#grooveRow').hidden = !!chart; $('#olane').hidden = !chart; $('#chartTip').hidden = !chart;
    if (!chart) { bars = []; $('#syncLbl').hidden = true; $('#auto').disabled = true; $('#score').hidden = true; grid(); return; }
    bars = songBars(chart); curBar = -1;
    set.bpm = set.bpms[key()] || chart.bpm; $('#bpm').value = set.bpm;
    const saved = set.offsets[key()];
    setOffset(saved ?? 0);
    $('#auto').disabled = !buf; $('#score').hidden = !(buf && opts.play);
    if (buf && saved === undefined) autoSync();
    $('#olaneIn').style.width = `${bars.length * CHART_W + 40}px`;
    $('#olaneIn').innerHTML = chartLane(bars) + '<div class="lhead" id="ohead"></div>';
    placeChart(0, 0);
  };
  // finds the song's tempo and the moment of its first bar in the file (the beat grid that best lands on the drums)
  function autoSync() {
    if (!buf || !chart) return;
    const n = buf.length, mono = new Float32Array(n), chs = buf.numberOfChannels;
    for (let c = 0; c < chs; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / chs; }
    const r = findSync(onsetEnvelope(mono, buf.sampleRate), chart.bpm);
    const lbl = $('#syncLbl'); lbl.hidden = false;
    if (!r) { lbl.textContent = 'לא הצלחתי למצוא את הקצב בקובץ. אפשר לסמן את הפעמה הראשונה עם 🎯 בזמן הניגון.'; return; }
    set.bpm = r.bpm; set.bpms[key()] = r.bpm; $('#bpm').value = r.bpm; setOffset(r.offset);
    lbl.textContent = `🪄 סונכרן: תיבה 1 מתחילה אחרי ${r.offset.toFixed(2)} שניות, ${r.bpm} פעימות בדקה. אם התווים קצת לפני או אחרי השיר, מתקנים עם הכפתורים למעלה.`;
  }
  showChart();
  if (buf) { $('#fname').textContent = `🎵 ${name} · ${Math.round(buf.duration)} שניות`; $('#go').disabled = false; }
  const stop = () => {
    if (!src) return;
    try { src.stop(); } catch (e) {} src = null; clearInterval(timer); cancelAnimationFrame(raf); audio.stopAll();
    const secs = audio.now() - startT; if (secs >= 20) { store.addPracticeTime(p, secs); store.markDay(p); store.save(); }
    $('#go').textContent = 'נגן ▶'; $('#mark').disabled = true; document.body.dataset.awake = ''; keepAwake(false);
  };
  const outLat = () => (audio.ctx.outputLatency || audio.ctx.baseLatency) || 0;
  const start = async () => {
    await audio.init(); audio.setMusicVolume((p.settings.backing || {}).vol ?? 0.7);
    startT = audio.now() + 0.15; src = audio.playBuffer(buf, startT);
    const beat = () => 60 / set.bpm;
    // the click follows the offset even when it is changed while the song plays
    let lastT = -Infinity;
    const sched = () => {
      const now = audio.now(), b = beat(), base = startT + set.offset;
      for (let n = Math.ceil((Math.max(now, lastT + b / 2) - base) / b), t = base + n * b; t < now + 0.3; n++, t = base + n * b) {
        if (set.click && t >= startT) audio.click(t, ((n % 4) + 4) % 4 === 0);
        lastT = t;
      }
    };
    sched(); timer = setInterval(sched, 50);
    const draw = () => {
      const el = audio.now() - outLat() - startT - set.offset, b = el / beat(), step = Math.floor(((b * 4) % 16 + 16) % 16);
      $$('#beats i').forEach((e, i) => e.classList.toggle('on', el >= 0 && Math.floor(b) % 4 === i && b % 1 < 0.25));
      if (chart) { const pos = chartPos(el, set.bpm, bars.length); placeChart(pos.bar, pos.frac); }
      else $$('#ogrid [data-col]').forEach(e => e.classList.toggle('on', el >= 0 && +e.dataset.col === step));
      raf = requestAnimationFrame(draw);
    };
    draw(); src.onended = () => stop();
    $('#go').textContent = '⏹ עצור'; $('#mark').disabled = false; document.body.dataset.awake = '1'; keepAwake(true);
  };
  $('#file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    stop(); await audio.init();
    try { buf = await audio.ctx.decodeAudioData(await f.arrayBuffer()); name = f.name; $('#fname').textContent = `🎵 ${name} · ${Math.round(buf.duration)} שניות`; $('#go').disabled = false; if (chart) showChart(); }
    catch (err) { buf = null; $('#fname').textContent = 'את הקובץ הזה אי אפשר לנגן. נסו קובץ mp3 או m4a.'; $('#go').disabled = true; }
  };
  $('#chart').onchange = e => { set.chart = e.target.value; store.save(); showChart(); };
  $('#auto').onclick = () => autoSync();
  $('#score').onclick = () => { if (!buf || !chart || !opts.play) return; stop(); stopSpeaking(); opts.play(chart, { buf, name, offset: set.offset, bpm: set.bpm }); };
  $('#bpm').onchange = e => { set.bpm = Math.max(40, Math.min(220, +e.target.value || 100)); if (chart) set.bpms[key()] = set.bpm; store.save(); };
  $('#tap').onclick = () => { taps.push(performance.now() / 1000); taps = taps.slice(-8); const b = tapTempo(taps); if (b) { set.bpm = b; $('#bpm').value = b; store.save(); } };
  $('#offset').oninput = e => setOffset(+e.target.value);
  $$('[data-nudge]').forEach(b => b.onclick = () => setOffset(set.offset + +b.dataset.nudge));
  $('#mark').onclick = () => { if (src) setOffset(audio.now() - outLat() - startT); };
  $('#groove').onchange = e => { set.groove = e.target.value; store.save(); grid(); };
  $('#click').onchange = e => { set.click = e.target.checked; store.save(); };
  $('#go').onclick = () => src ? stop() : start();
  $('#back').onclick = () => { stop(); stopSpeaking(); back(); };
}
