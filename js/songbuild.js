// A new song from its recording, in four steps on one screen:
//  1. pick the audio file: the tempo and the first bar are found from the recording itself
//  2. listen and tap at the start of every part: the taps become whole bars, so the chart can't drift
//  3. for each part pick a beat, or draw your own on a grid (the sheet music follows the grid)
//  4. save: the chart is kept on this device with its sync, and opens for a scored play with the recording
// The file is only played here; it is never uploaded or saved by Ritmo.
import { audio } from './audio.js';
import * as store from './store.js';
import { render, coachHTML, say, $, $$, esc, toast, keepAwake, stopSpeaking } from './ui.js';
import { GROOVES, FILLS, PART_DRUMS, ROW_NAMES, validateSong, onsetEnvelope, findSync, estimateTempo, marksToSections } from './songs.js';
import { GROOVE_HE, FILL_HE } from './songedit.js';
import { notationSVG, songBarNotation } from './notation.js';
import { COUNTS16 } from './lineardata.js';
import { Player, STYLE_BY_ID } from './backing.js';

const GRID_ROWS = ['crash', 'hat', 'snare', 'tom1', 'tom3', 'kick'];
const copyRows = r => Object.fromEntries(PART_DRUMS.filter(k => r && r[k] && r[k].length).map(k => [k, [...r[k]]]));

export function songBuilder(p, back, play) {
  const S = { buf: null, name: '', env: null, bpm: 0, offset: 0, marks: [], title: '', parts: [], step: 1 };
  let src = null, startT = 0, raf = 0, prev = null;
  const barLen = () => 240 / S.bpm;
  const totalBars = () => (S.buf ? Math.max(1, Math.floor((S.buf.duration - S.offset) / barLen() + 0.25)) : 0);
  const sections = () => marksToSections(S.marks, totalBars());
  // one settings entry per part (a part longer than 32 bars is split into sections that share it)
  const partOf = i => S.parts[i] || (S.parts[i] = { name: i === 0 ? 'פתיחה' : `חלק ${i + 1}`, groove: 'beat8', fill: '', crash: i > 0, part: null });
  const outLat = () => (audio.ctx && (audio.ctx.outputLatency || audio.ctx.baseLatency)) || 0;
  const nowInFile = () => audio.now() - outLat() - startT;

  const stopAudio = () => { if (src) { try { src.stop(); } catch (e) {} src = null; } if (prev) { prev.stop(); prev = null; } cancelAnimationFrame(raf); document.body.dataset.awake = ''; keepAwake(false); };
  const leave = () => { stopAudio(); stopSpeaking(); back(); };

  const draw = () => {
    stopAudio();
    const secs = S.buf ? sections() : [];
    const nParts = secs.length ? secs[secs.length - 1].part + 1 : 0;
    render(`
      <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">🎙️ שיר חדש מהקלטה</h2></div>
      ${coachHTML('מוסיפים שיר בארבעה צעדים. הקובץ נשאר רק במכשיר הזה.')}
      <div class="card col">
        <b>1. הקלטה</b>
        <label class="btn" for="bfile">📂 בחירת קובץ שמע</label><input type="file" id="bfile" accept="audio/*" hidden>
        <p class="small" id="bname">${S.buf ? `🎵 ${esc(S.name)} · ${Math.round(S.buf.duration)} שניות` : 'עוד לא נבחר קובץ.'}</p>
        ${S.buf ? `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <span class="chip tnum">🥁 ${S.bpm} פעימות בדקה</span><button class="btn sm" id="half">÷2</button><button class="btn sm" id="dbl">×2</button>
          <span class="small">תיבה 1 אחרי <b class="tnum">${S.offset.toFixed(2)}</b> שניות</span></div>
          <p class="small muted">אם השיר מרגיש פי שניים מהר או לאט מהמספר, לוחצים ×2 או ÷2.</p>` : ''}
      </div>
      ${S.buf ? `<div class="card col">
        <b>2. איפה מתחיל כל חלק</b>
        <p class="small">לוחצים נגן, ובכל פעם שמתחיל חלק חדש בשיר (בית, פזמון, סולו, שקט) לוחצים "חלק חדש כאן". ריתמו מעגל לתיבה הקרובה.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="bplay">נגן ▶</button><button class="btn primary" id="mark" disabled>➕ חלק חדש כאן</button><button class="btn sm" id="undo" ${S.marks.length ? '' : 'disabled'}>↩ ביטול האחרון</button></div>
        <p class="small tnum" id="pos">${totalBars()} תיבות בשיר · ${nParts} חלקים</p>
      </div>
      <div class="card col">
        <b>3. מה התופים מנגנים בכל חלק</b>
        ${Array.from({ length: nParts }, (_, i) => partCard(i, secs.filter(x => x.part === i))).join('')}
      </div>
      <div class="card col">
        <b>4. שמירה</b>
        <label class="col small">שם השיר<input class="field" id="btitle" value="${esc(S.title || S.name.replace(/\.[^.]+$/, ''))}"></label>
        <p class="small err" id="berr" hidden></p>
        <button class="btn primary huge" id="bsave">שמירה ולנגן עם ציון ⭐</button>
      </div>` : ''}`);
    bind(nParts);
  };

  const partCard = (i, secs) => {
    const x = partOf(i), from = secs[0].from, bars = secs.reduce((a, s) => a + s.bars, 0);
    const rows = x.groove === 'custom' ? x.part : GROOVES[x.groove];
    return `<div class="col bpart" data-i="${i}" style="gap:6px;border-top:1px solid var(--stage-line);padding-top:8px">
      <div class="row" style="gap:8px"><input class="field grow" data-f="name" value="${esc(x.name)}" aria-label="שם החלק"><span class="small tnum">תיבות ${from + 1}–${from + bars}</span></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="col small grow">מקצב<select class="field" data-f="groove"><option value="custom" ${x.groove === 'custom' ? 'selected' : ''}>✏️ מקצב משלי</option>${Object.keys(GROOVES).map(g => `<option value="${g}" ${g === x.groove ? 'selected' : ''}>${GROOVE_HE[g] || g}</option>`).join('')}</select></label>
        <label class="col small grow">בתיבה האחרונה<select class="field" data-f="fill">${Object.keys(FILL_HE).map(f => `<option value="${f}" ${f === (x.fill || '') ? 'selected' : ''}>${FILL_HE[f]}</option>`).join('')}</select></label>
      </div>
      <label class="row small" style="gap:6px"><input type="checkbox" data-f="crash" ${x.crash ? 'checked' : ''}> מתחיל בקראש</label>
      ${x.groove === 'custom' ? gridHTML(i, x.part) : ''}
      <div class="notation" dir="ltr">${notationSVG(songBarNotation(rows || {}), { repeat: false })}</div>
      <div class="row" style="gap:8px"><button class="btn sm" data-hear="${i}">🔊 להקשיב לחלק</button></div>
    </div>`;
  };
  const gridHTML = (i, part) => `<div class="bgrid s16 bedit" dir="ltr" data-i="${i}"><span></span>${COUNTS16.map((c, k) => `<b data-col="${k}">${c}</b>`).join('')}${GRID_ROWS.map(r => `<span>${ROW_NAMES[r]}</span>${COUNTS16.map((_, k) => `<i class="${r} ${part && part[r] && part[r].includes(k) ? 'x' : ''}" data-row="${r}" data-col="${k}" role="button"></i>`).join('')}`).join('')}</div>
    <p class="small muted">נוגעים בריבוע כדי להוסיף או להוריד מכה. התווים מתעדכנים מיד.</p>`;

  const resync = bpm => {
    const r = findSync(S.env, bpm); if (!r) return;
    S.bpm = r.bpm; S.offset = r.offset;
  };

  const bind = nParts => {
    $('#back').onclick = leave;
    $('#bfile').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      stopAudio(); await audio.init();
      try {
        S.buf = await audio.ctx.decodeAudioData(await f.arrayBuffer()); S.name = f.name; S.marks = []; S.parts = [];
        const n = S.buf.length, mono = new Float32Array(n), chs = S.buf.numberOfChannels;
        for (let c = 0; c < chs; c++) { const d = S.buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / chs; }
        S.env = onsetEnvelope(mono, S.buf.sampleRate);
        const est = estimateTempo(S.env);
        if (!est) throw new Error('short');
        resync(est);
      } catch (err) { S.buf = null; toast('את הקובץ הזה אי אפשר לנגן. נסו קובץ mp3 או m4a.'); }
      draw();
    };
    if (!S.buf) return;
    $('#half').onclick = () => { resync(S.bpm / 2); S.marks = []; draw(); };
    $('#dbl').onclick = () => { resync(S.bpm * 2); S.marks = []; draw(); };
    $('#bplay').onclick = async () => {
      if (src) { stopAudio(); $('#bplay').textContent = 'נגן ▶'; $('#mark').disabled = true; return; }
      await audio.init(); audio.setMusicVolume((p.settings.backing || {}).vol ?? 0.7);
      startT = audio.now() + 0.15; src = audio.playBuffer(S.buf, startT);
      src.onended = () => { if (src) { src = null; draw(); } };
      $('#bplay').textContent = '⏹ עצור'; $('#mark').disabled = false; document.body.dataset.awake = '1'; keepAwake(true);
      const tick = () => {
        const t = nowInFile(), bar = Math.floor((t - S.offset) / barLen());
        const el = $('#pos'); if (el) el.textContent = t < S.offset ? `עוד ${(S.offset - t).toFixed(1)} שניות לתיבה 1` : `תיבה ${bar + 1} מתוך ${totalBars()} · ${S.marks.length + 1} חלקים`;
        raf = requestAnimationFrame(tick);
      };
      tick();
    };
    $('#mark').onclick = () => {
      if (!src) return;
      const bar = Math.round((nowInFile() - S.offset) / barLen());
      if (bar <= 0 || bar >= totalBars() || S.marks.includes(bar)) return toast('כאן כבר מתחיל חלק');
      S.marks.push(bar); S.marks.sort((a, b) => a - b);
      $('#undo').disabled = false;
      toast(`חלק חדש מתיבה ${bar + 1}`);
    };
    $('#undo').onclick = () => { if (src) stopAudio(); S.marks.pop(); draw(); };
    // the parts are drawn after playback stops, so tapping doesn't rebuild the screen under the player's finger
    $('#bplay').addEventListener('click', () => { if (!src && S.marks.length) draw(); });

    $$('.bpart').forEach(el => {
      const i = +el.dataset.i, x = partOf(i), f = k => el.querySelector(`[data-f="${k}"]`);
      f('name').onchange = e => { x.name = e.target.value.trim() || `חלק ${i + 1}`; };
      f('fill').onchange = e => { x.fill = e.target.value; };
      f('crash').onchange = e => { x.crash = e.target.checked; };
      f('groove').onchange = e => {
        const g = e.target.value;
        if (g === 'custom' && !x.part) x.part = copyRows(GROOVES[x.groove] || GROOVES.beat8);
        x.groove = g; draw();
      };
    });
    $$('.bedit i[data-row]').forEach(c => c.onclick = () => {
      const x = partOf(+c.closest('.bedit').dataset.i), r = c.dataset.row, k = +c.dataset.col;
      const on = new Set(x.part[r] || []); on.has(k) ? on.delete(k) : on.add(k);
      x.part[r] = [...on].sort((a, b) => a - b); if (!x.part[r].length) delete x.part[r];
      c.classList.toggle('x');
      c.closest('.bpart').querySelector('.notation').innerHTML = notationSVG(songBarNotation(x.part), { repeat: false });
    });
    $$('[data-hear]').forEach(b => b.onclick = async () => {
      if (prev) { prev.stop(); prev = null; return; }
      await audio.init();
      const x = partOf(+b.dataset.hear), rows = x.groove === 'custom' ? x.part : GROOVES[x.groove];
      const fill = x.fill ? FILLS[x.fill] : null, style = STYLE_BY_ID.rock;
      const bars = [rows, rows, rows, fill || rows].map(part => ({ style, chord: 'Am', melody: null, part, swing: 0 }));
      prev = new Player(audio, { bpm: S.bpm, bars, drums: false });
      prev.play(audio.now() + 0.15);
    });
    $('#bsave').onclick = () => {
      const title = $('#btitle').value.trim(); S.title = title;
      const secs = sections();
      const song = { id: 'my' + Date.now().toString(36), title, credit: 'שיר שהוספנו מהקלטה', style: 'rock', bpm: S.bpm, level: 1,
        sections: secs.map((sct, j) => {
          const x = partOf(sct.part), firstOfPart = j === 0 || secs[j - 1].part !== sct.part, lastOfPart = j === secs.length - 1 || secs[j + 1].part !== sct.part;
          const sec = { name: x.name, bars: sct.bars, chords: ['Am'], groove: x.groove };
          if (x.groove === 'custom') sec.part = copyRows(x.part);
          if (x.fill && lastOfPart) sec.fill = x.fill;
          if (x.crash && firstOfPart) sec.crash = true;
          return sec;
        }) };
      const errs = validateSong(song);
      if (errs.length) { const e = $('#berr'); e.hidden = false; e.textContent = errs.join(' · '); return; }
      store.setCustomSongs([...store.customSongs(), song]);
      // the sync found here is kept for this chart and this file, so playing with the file needs no new sync
      const own = p.settings.ownFile || (p.settings.ownFile = { bpm: 100, offset: 0, groove: 'beat8', click: true });
      own.offsets = own.offsets || {}; own.bpms = own.bpms || {};
      own.offsets[`${song.id}|${S.name}`] = S.offset; own.bpms[`${song.id}|${S.name}`] = S.bpm;
      store.save();
      stopAudio(); toast('השיר נשמר 🎵');
      play(song, { buf: S.buf, name: S.name, offset: S.offset, bpm: S.bpm });
    };
  };
  draw();
  say('בוחרים קובץ של שיר, ומוסיפים אותו בארבעה צעדים.');
}
