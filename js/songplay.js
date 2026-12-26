// Song play-along: the song's chart scrolls bar by bar under a playhead, the app plays the band (bass, chords,
// melody), and the drummer plays the drum part. Listen first with the drums in, loop a section, slow down.
// A graded take of the whole song at full tempo earns stars.
import { audio } from './audio.js';
import { Grader, TIPS } from './grader.js';
import * as store from './store.js';
import { render, coachHTML, say, mood, $, $$, esc, confetti, keepAwake, starsHTML, stopSpeaking, toast } from './ui.js';
import { calibrationFlow, ensureMic, applyCalib, micErrorHTML, btSlotHTML, fillBtSlot } from './calib.js';
import { STYLE_BY_ID, Player } from './backing.js';
import { SONGS, SONG_BY_ID, songBars, rowList, songRound, groupSongs, ROW_ORDER, ROW_NAMES } from './songs.js';
import { songEditor, exportSongs, importSongs, ownFile } from './songedit.js';
import { notationSVG, songBarNotation, markNote } from './notation.js';
import { songBuilder } from './songbuild.js';

const SPEEDS = [60, 75, 90, 100];
let BAR_W = 196; // wider bars on the big chart (playing with a recording)
// which kit drums count for a row (a ride or crash can stand in for the hi-hat)
const ACCEPT = { hat: ['hat', 'ride', 'crash'], ride: ['ride', 'hat'], crash: ['crash', 'ride'], snare: ['snare'], kick: ['kick'], tom1: ['tom1', 'tom2'], tom3: ['tom3', 'tom4'] };

export function songState(p, id) {
  p.songs = p.songs || {};
  if (!p.songs[id]) p.songs[id] = { stars: 0, best: 0, plays: 0, done: 0, lastTs: 0 };
  return p.songs[id];
}
export const songStars = p => allSongs(p).reduce((a, s) => a + songState(p, s.id).stars, 0);
// the app's songs and the ones written on this device in the chart editor
export const allSongs = () => [...SONGS, ...store.customSongs()];
const songById = id => SONG_BY_ID[id] || store.customSongs().find(s => s.id === id);

// the level of a written song to open: the one played last, else the first
function levelPick(p, g) { const id = (p.settings.songLevel || {})[g.key]; return g.songs.find(x => x.id === id) || g.songs[0]; }
const familyOf = song => groupSongs(allSongs()).find(g => g.songs.some(x => x.id === song.id));

let log = null;
export function songsMenu(p, onExit) {
  if (!log) log = { ts: Date.now(), rounds: 0, xp: 0, best: 0, seconds: 0 };
  const card = s => { const st = songState(p, s.id), style = STYLE_BY_ID[s.style];
    return `<button class="songcard" data-song="${s.id}"><span class="row" style="gap:8px"><span class="sic">${style ? style.icon : '🎵'}</span><b class="grow">${esc(s.title)}</b>${st.plays ? starsHTML(st.stars) : ''}</span>
      <small class="muted">${esc(s.credit || '')}</small><small class="tnum">${'🥁'.repeat(s.level || 1)} · ${s.bpm} פעימות בדקה · ${songBars(s).length} תיבות</small></button>`; };
  // one entry per written song: its levels sit inside it, and it opens on the level played last
  const mineCard = g => {
    if (g.songs.length === 1) { const s = g.songs[0]; return card(s).replace('</button>', `<span class="row"><span class="btn sm" data-edit="${s.id}" role="button">✏️ עריכה</span></span></button>`); }
    const s = levelPick(p, g), best = Math.max(...g.songs.map(x => songState(p, x.id).stars)), played = g.songs.some(x => songState(p, x.id).plays), style = STYLE_BY_ID[s.style];
    return `<button class="songcard" data-song="${s.id}"><span class="row" style="gap:8px"><span class="sic">${style ? style.icon : '🎵'}</span><b class="grow">${esc(g.name)}</b>${played ? starsHTML(best) : ''}</span>
      <small class="muted">${esc(s.credit || '')}</small><small class="tnum">${g.songs.length} שלבים · ${s.bpm} פעימות בדקה · ${songBars(s).length} תיבות</small>
      <span class="row"><span class="btn sm" data-edit="${s.id}" role="button">✏️ עריכת שלב ${g.steps[g.songs.indexOf(s)]}</span></span></button>`; };
  const pd = SONGS.filter(s => /נחלת הכלל/.test(s.credit)), orig = SONGS.filter(s => !/נחלת הכלל/.test(s.credit)), mine = store.customSongs();
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="חזרה">→</button><h2 class="grow">🎼 שירים</h2><span class="chip">⭐ ${songStars(p)} / ${allSongs().length * 3}</span></div>
    ${coachHTML('בוחרים שיר, מקשיבים איך התופים נשמעים, ואז מנגנים עם הלהקה.')}
    <h3>שירים ישנים שכולם מכירים</h3><div class="songlist">${pd.map(card).join('')}</div>
    <h3>שירים מקוריים של ריתמו</h3><div class="songlist">${orig.map(card).join('')}</div>
    <h3>שירים שכתבנו</h3>${mine.length ? `<div class="songlist">${groupSongs(mine).map(mineCard).join('')}</div>` : '<p class="muted small">עוד אין. אפשר לכתוב שיר משלכם: חלקים, אקורדים ומה המתופף מנגן.</p>'}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="newSong">✏️ שיר חדש</button><button class="btn" id="own">🎧 לנגן עם שיר משלי</button><button class="btn" id="build">🎙️ שיר חדש מהקלטה</button>
      ${mine.length ? '<button class="btn quiet" id="expSongs">שמירת השירים לקובץ</button>' : ''}<label class="btn quiet" for="impSongs">טעינת שירים מקובץ</label><input type="file" id="impSongs" accept="application/json,.json" hidden></div>
    <p class="muted small">את השירים הישנים כתבו לפני יותר ממאה שנה, אז מותר לנגן אותם. הליווי והמנגינה מתנגנים מהאפליקציה עצמה.</p>`);
  say('איזה שיר ננגן?');
  $('#back').onclick = () => {
    stopSpeaking();
    if (log.rounds) store.finishSession(p, { ts: log.ts, dur: Math.round(log.seconds), rounds: log.rounds, xp: log.xp, best: log.best, events: [], songs: true });
    log = null; onExit();
  };
  $$('[data-song]').forEach(b => b.onclick = e => {
    if (e.target.closest('[data-edit]')) return songEditor(p, () => songsMenu(p, onExit), songById(e.target.closest('[data-edit]').dataset.edit));
    songScreen(p, songById(b.dataset.song), onExit);
  });
  $('#newSong').onclick = () => songEditor(p, () => songsMenu(p, onExit));
  // your own recording: back from its scored play returns to it with the file still loaded
  const openOwn = (pre = {}) => ownFile(p, () => songsMenu(p, onExit), { ...pre,
    play: (song, rec) => songScreen(p, song, onExit, null, { rec, back: () => openOwn({ buf: rec.buf, name: rec.name }) }) });
  $('#own').onclick = () => openOwn();
  $('#build').onclick = () => songBuilder(p, () => songsMenu(p, onExit),
    (song, rec) => songScreen(p, song, onExit, null, { rec, back: () => openOwn({ buf: rec.buf, name: rec.name }) }));
  if ($('#expSongs')) $('#expSongs').onclick = exportSongs;
  $('#impSongs').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const n = await importSongs(f); toast(n ? `נטענו ${n} שירים` : 'לא נמצאו שירים בקובץ'); } catch (err) { toast('הקובץ לא תקין'); } songsMenu(p, onExit); };
}

// fixed: every bar shows the same drum rows in the same places (easier to read from the drum seat)
function laneHTML(bars, fixed = false) {
  const used = fixed ? ROW_ORDER.filter(k => bars.some(b => b.rows[k] && b.rows[k].length)) : null;
  const rowsOf = b => fixed ? used.map(k => ({ cls: k, on: b.rows[k] || [] })) : rowList(b.rows);
  return bars.map((b, i) => `<div class="sngbar${b.fill ? ' fill' : ''}${b.first ? ' first' : ''}" data-b="${i}" style="width:${BAR_W}px">
    <div class="shead">${b.first ? `<b>${esc(b.name)}</b>` : '<b></b>'}<span>${fixed ? '' : esc(b.chord)}</span><small class="tnum">${i + 1}</small></div>
    <div class="sgrid">${rowsOf(b).map(r => Array.from({ length: 16 }, (_, k) => `<i class="${r.cls}${r.on.includes(k) ? ' x' : ''}" data-col="${k}" data-row="${r.cls}"></i>`).join('')).join('')}</div>
  </div>`).join('');
}
const LEGEND_COL = { crash: '#FFE27A', ride: '#FFC433', hat: '#FFC433', snare: '#FF7324', tom1: '#2DBE7E', tom3: '#0E8FA8', kick: '#2E66F5' };
const legendHTML = bars => `<div class="row small" style="gap:12px;justify-content:center;flex-wrap:wrap">${ROW_ORDER.filter(k => bars.some(b => b.rows[k] && b.rows[k].length)).map(k => `<span><span style="color:${LEGEND_COL[k]}">■</span> ${ROW_NAMES[k]}</span>`).join('')}</div>`;
// the recording plays so that chart bar `fromBar` falls at t0 (it starts mid-file when needed)
function recPlayer(rec, t0, fromBar, bpm) {
  const fileAt = rec.offset + fromBar * 240 / bpm, startAt = Math.max(audio.now() + 0.05, t0 - fileAt), off = Math.max(0, fileAt - (t0 - startAt));
  const s = audio.ctx.createBufferSource(); s.buffer = rec.buf; s.connect(audio.musicBus()); s.start(startAt, off);
  const h = { playing: true, stop() { h.playing = false; try { s.stop(); } catch (e) {} } };
  s.onended = () => { h.playing = false; };
  return h;
}

// ctx.rec: play along with the user's own recording ({ buf, name, offset, bpm }) instead of the app's band; ctx.back: where back goes
// While it plays (listening or a graded take), the part buttons jump straight to that part.
function songScreen(p, song, onExit, result = null, ctx = null, autoPlay = false) {
  const rec = ctx && ctx.rec;
  BAR_W = rec ? 250 : 196;
  const st = songState(p, song.id), style = STYLE_BY_ID[song.style], bars = songBars(song);
  const fam = familyOf(song);
  if (fam && fam.songs.length > 1) { (p.settings.songLevel = p.settings.songLevel || {})[fam.key] = song.id; store.save(); }
  const set = p.settings.songPlay || (p.settings.songPlay = { speed: 100, melody: true, loop: false, sec: -1 });
  if (set.sec >= song.sections.length) set.sec = -1;
  const range = () => {
    if (set.sec < 0) return [0, bars.length];
    const from = song.sections.slice(0, set.sec).reduce((a, s) => a + s.bars, 0);
    return [from, from + song.sections[set.sec].bars];
  };
  const bpmNow = () => rec ? rec.bpm : Math.round(song.bpm * set.speed / 100);
  const mic = p.settings.surface !== 'kit' && !p.settings.headphones;
  let player = null, raf = 0;
  render(`
    <div class="row"><button class="iconbtn" id="back" aria-label="כל השירים">→</button><h2 class="grow">${esc(song.title)}</h2>${starsHTML(st.stars)}</div>
    ${coachHTML('')}
    <div class="stagecard">
      <div class="hwinfo"><span>${rec ? `🎧 ${esc(rec.name)}` : `${style ? `${style.icon} ${esc(style.name)}` : ''} · ${esc(song.credit || '')}`}</span><span class="tnum"><button class="chip ntntog" id="ntnTog" aria-pressed="${ntnOn(p)}">🎼 ${ntnOn(p) ? 'להסתיר תווים' : 'להראות תווים'}</button> <span id="bpmLbl">🥁 ${bpmNow()}</span></span></div>
      ${ntnOn(p) ? '<div class="notation songntn" id="sNtn" dir="ltr"><div class="ntnpair"><div class="ntnbar" id="ntnA"></div><div class="ntnbar next" id="ntnB"></div></div></div>' : ''}
      <div class="lane${rec ? ' big' : ''}" id="lane" dir="ltr"><div class="laneIn" id="laneIn" style="width:${bars.length * BAR_W + 40}px">${laneHTML(bars, !!rec)}<div class="lhead" id="lhead"></div></div></div>
      ${rec ? legendHTML(bars) : ''}
      <div class="bigcount tnum" id="bigcount" aria-hidden="true"></div>
      ${mic ? `<p class="small notice">${rec ? 'בלי אוזניות המיקרופון שומע גם את השיר. עם אוזניות או עם תופים חשמליים הבדיקה מדויקת יותר.' : 'בלי אוזניות המיקרופון שומע גם את הלהקה. עם אוזניות או עם תופים חשמליים הבדיקה מדויקת יותר.'}</p>` : ''}
      ${btSlotHTML()}
    </div>
    ${result ? resultHTML(result) : ''}
    <div class="card col" id="opts">
      ${fam && fam.songs.length > 1 ? `<div class="row secrow"><span class="small">שלב:</span>${fam.songs.map((x, i) => `<button class="btn sm ${x.id === song.id ? 'sel' : ''}" data-lvl="${esc(x.id)}">שלב ${fam.steps[i]}</button>`).join('')}</div>` : ''}
      <div class="row secrow"><span class="small">חלק:</span><button class="btn sm ${set.sec < 0 ? 'sel' : ''}" data-sec="-1">כל השיר</button>${song.sections.map((s, i) => `<button class="btn sm ${set.sec === i ? 'sel' : ''}" data-sec="${i}">${esc(s.name)}</button>`).join('')}</div>
      ${rec ? '<p class="small muted">מנגנים עם השיר המקורי, במהירות שלו. הכוכבים על כל השיר.</p>' : `<div class="row secrow"><span class="small">מהירות:</span>${SPEEDS.map(v => `<button class="btn sm ${set.speed === v ? 'sel' : ''}" data-speed="${v}">${v}%</button>`).join('')}</div>
      <div class="row small" style="gap:14px;flex-wrap:wrap">
        <label class="row" style="gap:6px"><input type="checkbox" id="melody" ${set.melody ? 'checked' : ''}> מנגינה</label>
        <label class="row" style="gap:6px"><input type="checkbox" id="loop" ${set.loop ? 'checked' : ''}> בלופ (בהקשבה)</label>
      </div>`}
    </div>
    <div class="row" style="justify-content:center" id="ctl"><button class="btn" id="listen">🔊 להקשיב</button><button class="btn primary huge" id="play">${result ? 'עוד פעם' : 'לנגן!'}</button></div>`);
  if (result) requestAnimationFrame(() => { const f = $('#ringFg'); if (f) f.style.strokeDashoffset = 2 * Math.PI * 52 * (1 - result.m.score / 100); });
  ntnState = ntnOn(p) ? { bars, shown: -1 } : null;
  const [f0] = range(); placeHead(f0, 0);
  fillBtSlot();
  if (result && result.m.marks) result.m.marks.forEach(x => markCell(x, x.j));
  const refresh = () => { stop(); songScreen(p, song, onExit, result, ctx); };
  let mode = '', jump = false;
  $$('[data-sec]').forEach(b => b.onclick = () => {
    set.sec = +b.dataset.sec; store.save();
    $$('[data-sec]').forEach(x => x.classList.toggle('sel', x === b));
    if (mode === 'listen') { stop(); startListen(); }
    else if (mode === 'take' && songAbort) { jump = true; songAbort(); }
    else refresh();
  });
  $('#ntnTog').onclick = () => { p.settings.notation = !ntnOn(p); store.save(); refresh(); };
  $$('[data-lvl]').forEach(b => b.onclick = () => { const next = fam.songs.find(x => x.id === b.dataset.lvl); if (!next || next.id === song.id) return; stop(); songScreen(p, next, onExit, null, ctx); });
  $$('[data-speed]').forEach(b => b.onclick = () => { set.speed = +b.dataset.speed; store.save(); refresh(); });
  if ($('#melody')) $('#melody').onchange = e => { set.melody = e.target.checked; store.save(); };
  if ($('#loop')) $('#loop').onchange = e => { set.loop = e.target.checked; store.save(); };
  const stop = () => { if (player) player.stop(); player = null; mode = ''; cancelAnimationFrame(raf); document.body.dataset.awake = ''; keepAwake(false); };
  $('#back').onclick = () => { stop(); stopSpeaking(); if (ctx && ctx.back) ctx.back(); else songsMenu(p, onExit); };
  // the band: bass, chords and melody of each bar, plus the drum part when listening
  const band = (from, to, withDrums, loop) => {
    const list = bars.slice(from, to).map(b => ({ style, chord: b.chord, melody: set.melody ? b.melody : null, part: withDrums ? b.rows : null, swing: style.swing }));
    return { bars: loop ? i => list[i % list.length] : list, list };
  };
  const follow = (t0, from, n, loop) => {
    const outLat = (audio.ctx.outputLatency || audio.ctx.baseLatency) || 0, barLen = 240 / bpmNow(), big = $('#bigcount');
    const draw = () => {
      const el = audio.now() - outLat - t0;
      if (el < 0) { if (big) big.textContent = String(Math.max(1, 4 - Math.floor(-el / (barLen / 4)))); }
      else {
        if (big) big.textContent = '';
        let bi = Math.floor(el / barLen); if (loop) bi %= n; else bi = Math.min(bi, n - 1);
        placeHead(from + bi, (el / barLen) % 1);
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
  };
  let listenT = 0;
  const startListen = () => {
    const [from, to] = range(), loop = set.loop && !rec;
    let t0;
    if (rec) { t0 = audio.now() + 0.2 + (from === 0 ? rec.offset : 0); player = recPlayer(rec, t0, from, bpmNow()); }
    else { const { bars: list } = band(from, to, true, loop); t0 = audio.now() + 0.2; player = new Player(audio, { bpm: bpmNow(), bars: list, drums: false }); player.play(t0); }
    follow(t0, from, to - from, loop);
    mode = 'listen'; $('#listen').textContent = '⏹ עצור'; document.body.dataset.awake = '1'; keepAwake(true);
    clearTimeout(listenT);
    const mine = player;
    if (!loop) listenT = setTimeout(() => { if (player === mine && player && !player.playing) { stop(); if (document.contains($('#listen'))) $('#listen').textContent = '🔊 להקשיב'; } }, ((to - from) * 240 / bpmNow() + 1) * 1000);
  };
  $('#listen').onclick = async () => {
    if (player) { stop(); $('#listen').textContent = '🔊 להקשיב'; return; }
    await audio.init(); stopSpeaking(); audio.setMusicVolume((p.settings.backing || {}).vol ?? 0.7);
    startListen();
  };
  $('#play').onclick = async () => {
    { const [a, b] = range(); if (!bars.slice(a, b).some(x => Object.values(x.rows).some(v => v.length))) return toast('בחלק הזה התופים שותקים. בחרו חלק אחר.'); }
    stop(); $$('#opts button:not([data-sec]), #opts input, #back, #listen, #play').forEach(b => b.disabled = true);
    await audio.init(); stopSpeaking();
    const hadCalib = !!store.calib(p);
    if (!await prepareMic(p) || !hadCalib) return songScreen(p, song, onExit, null, ctx);
    mode = 'take';
    const m = await take(p, song, bars, range(), bpmNow(), band, follow, h => (player = h), rec);
    player = null; mode = ''; cancelAnimationFrame(raf);
    if (jump) return songScreen(p, song, onExit, null, ctx, true);
    if (!m) return songScreen(p, song, onExit, result, ctx);
    songScreen(p, song, onExit, afterTake(p, song, m, rec ? { ...set, speed: 100 } : set), ctx);
  };
  if (autoPlay) { $('#play').click(); return; }
  if (result) say(result.line, { mood: result.m.stars >= 2 ? 'cheer' : null }).then(() => mood(null));
  else say(st.plays ? `ממשיכים עם ${song.title}. מוכן?` : 'קודם תקשיב לשיר עם התופים, ואז תנגן את התופים בעצמך.');
}

// a judged hit on the chart; after the take the marks stay, so mistakes can be found
function markCell(n, j) { const e = document.querySelector(`#laneIn .sngbar[data-b="${n.bar}"] i[data-col="${n.col}"]${n.row ? `[data-row="${n.row}"]` : ''}`); if (e) e.dataset.j = j; }
// the notation panel: the bar being played (its note lit) and the next one, to read ahead
const ntnOn = p => p.settings.notation !== false;
let ntnState = null;
function placeNtn(bar, frac) {
  const st = ntnState, A = $('#ntnA'), B = $('#ntnB'); if (!st || !A || !B) return;
  const bars = st.bars;
  if (st.shown !== bar) {
    st.shown = bar;
    const cap = i => { const b = bars[i]; return `<div class="ntncap"><b>${b.first ? esc(b.name) : ''}</b><small class="tnum">${i + 1}</small></div>`; };
    A.innerHTML = cap(bar) + notationSVG(songBarNotation(bars[bar].rows), { repeat: false });
    B.innerHTML = bar + 1 < bars.length ? cap(bar + 1) + notationSVG(songBarNotation(bars[bar + 1].rows), { repeat: false }) : '';
    st.n = songBarNotation(bars[bar].rows).slots.length; st.lit = -1;
  }
  const k = frac > 0 ? Math.min(st.n - 1, Math.floor(frac * st.n + 0.15)) : -1;
  if (k !== st.lit) { st.lit = k; markNote(A, k); }
}
function placeHead(bar, frac) {
  placeNtn(bar, frac);
  const lane = $('#lane'), h = $('#lhead'); if (!lane || !h) return;
  const x = 20 + (bar + frac) * BAR_W;
  h.style.transform = `translateX(${x}px)`;
  lane.scrollLeft = Math.max(0, x - lane.clientWidth * 0.3);
  $$('#laneIn .sngbar.now').forEach(e => { if (+e.dataset.b !== bar) e.classList.remove('now'); });
  const cur = document.querySelector(`#laneIn .sngbar[data-b="${bar}"]`); if (cur) cur.classList.add('now');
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

let songAbort = null; // ends the graded take that is running (no score)
function take(p, song, bars, [from, to], bpm, band, follow, setPlayer, rec = null) {
  return new Promise(resolve => {
    const c = store.calib(p) || { latency: 0.08, bleed: 0 }, style = STYLE_BY_ID[song.style];
    applyCalib(p);
    const t0 = audio.now() + 0.5 + 4 * 60 / bpm;
    const round = songRound(bars, bpm, t0, { from, to, swing: style ? style.swing : 0 });
    audio.config({ refractory: Math.max(0.035, round.iv * 0.3), enabled: true });
    round.clicks.filter(k => k.countIn).forEach(k => audio.click(k.t, k.strong));
    const mic = p.settings.surface !== 'kit' && !p.settings.headphones;
    // without headphones the band plays softer, so the microphone hears the drummer more than the speakers
    audio.setMusicVolume(mic ? 0.3 : ((p.settings.backing || {}).vol ?? 0.7));
    let player;
    if (rec) player = recPlayer(rec, t0, from, bpm);
    else { player = new Player(audio, { bpm, bars: band(from, to, false, false).list, drums: false, click: !!p.settings.headphones }); player.play(t0); }
    setPlayer(player);
    follow(t0, from, to - from, false);
    if (window.__ritmo && window.__ritmo.onRound) window.__ritmo.onRound(round);
    const opts = { latency: c.latency, bleed: p.settings.headphones ? 0 : c.bleed, hitLevel: c.hitLevel || 0 };
    const kit = p.settings.surface === 'kit' && audio.input === 'midi';
    const g = kit ? new SongKit(round, opts) : new Grader(round, opts);
    const marks = [];
    const mark = (n, j) => { marks.push({ bar: n.bar, col: n.col, row: n.row, j }); markCell(n, j); };
    const offOn = audio.onOnset(o => { if (o.midi && (o.drum === 'splash' || o.drum === 'pedal')) return; const r = g.onset(o); if (r && !r.extra) mark(r.note, r.judgement); });
    const missT = setInterval(() => g.missesUntil(audio.now()).forEach(n => mark(n, 'miss')), 80);
    document.body.dataset.awake = '1'; keepAwake(true);
    $('#ctl').innerHTML = `<span class="chip tnum">🥁 ${bpm}</span><button class="btn" id="stop">⏹ עצור</button>`;
    let finished = false;
    const done = val => {
      if (finished) return; finished = true; songAbort = null;
      player.stop(); offOn(); clearInterval(missT); clearTimeout(endT); audio.config({ enabled: true });
      document.body.dataset.awake = ''; keepAwake(false);
      resolve(val);
    };
    $('#stop').onclick = () => done(null);
    songAbort = () => done(null);
    const endT = setTimeout(() => {
      const secs = round.end - (t0 - 4 * 60 / bpm);
      store.addPracticeTime(p, secs);
      done(Object.assign(g.finalize({ surface: p.settings.surface }), { secs, full: from === 0 && to === bars.length, marks }));
    }, (round.end - audio.now() + 0.8) * 1000);
  });
}

// An electronic kit says which drum each hit was: one Grader per drum, one combined result.
class SongKit {
  constructor(base, opts) {
    this.extra = 0;
    this.parts = Object.entries(base.parts).map(([cls, notes]) => ({ cls, accept: ACCEPT[cls] || [cls],
      g: new Grader({ ...base, notes, cycleLen: notes.length, cyc: notes.map(() => ({ hand: 'R', acc: false })), dynMode: 'none' }, opts) }));
  }
  onset(o) {
    const part = this.parts.find(x => x.accept.includes(o.pad)) || this.parts.find(x => x.accept.includes(o.drum));
    if (!part) { this.extra++; return { extra: true }; }
    return part.g.onset(o);
  }
  missesUntil(now) { return this.parts.flatMap(x => x.g.missesUntil(now)); }
  finalize(o) {
    const ms = this.parts.map(x => ({ cls: x.cls, m: x.g.finalize(o) })), total = ms.reduce((a, x) => a + x.m.total, 0) || 1;
    const w = f => ms.reduce((a, x) => a + f(x.m) * x.m.total, 0) / total;
    const cnt = { perfect: 0, good: 0, early: 0, late: 0, miss: 0, extra: this.extra };
    ms.forEach(x => ['perfect', 'good', 'early', 'late', 'miss', 'extra'].forEach(k => cnt[k] += x.m.cnt[k]));
    const score = Math.max(0, Math.round(w(m => m.score) - Math.min(10, this.extra / total * 30)));
    const weak = []; ms.forEach(x => x.m.weak.forEach(k => { if (!weak.includes(k)) weak.push(k); }));
    return { score, cnt, total, meanOff: +w(m => m.meanOff).toFixed(4), sd: +w(m => m.sd).toFixed(4), weak, dyn: { drums: Object.fromEntries(ms.map(x => [x.cls, x.m.score])) },
      stars: score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0 };
  }
}

function afterTake(p, song, m, set) {
  const st = songState(p, song.id);
  st.plays++; st.lastTs = Date.now(); st.best = Math.max(st.best, m.score);
  const counts = m.full && set.speed === 100;
  if (counts) { st.stars = Math.max(st.stars, m.stars); if (m.stars >= 2) st.done++; }
  const xp = Math.round(m.score / 10) + (counts ? m.stars * 3 : 0); p.xp += xp;
  store.addRound(p, { ts: Date.now(), skill: song.id, bpm: Math.round(song.bpm * set.speed / 100), score: m.score, weak: m.weak, kind: 'song', cnt: m.cnt, meanOff: m.meanOff, sd: m.sd });
  store.tallyWeak(p, m.weak); store.save();
  if (log) { log.rounds++; log.xp += xp; log.best = Math.max(log.best, m.score); log.seconds += m.secs; }
  if (counts && m.stars >= 2) { audio.sfx('big'); confetti(m.stars === 3 ? 120 : 60); } else if (m.stars === 0) audio.sfx('oops'); else audio.sfx('soft');
  const praise = counts && m.stars === 3 ? 'ניגנת את כל השיר כמו מתופף בלהקה!' : m.stars >= 2 ? 'יפה מאוד!' : m.stars === 1 ? 'לא רע, יש התקדמות!' : 'זה בסדר, שיר שלם זה הרבה. נסה חלק אחד לאט.';
  const w = m.weak[0], tip = w && TIPS[w] ? TIPS[w].say : '';
  const note = counts ? '' : 'כוכבים מקבלים על כל השיר במהירות 100%.';
  return { m, xp, counts, line: [praise, tip, note].filter(Boolean).join(' ') };
}

function resultHTML({ m, xp, counts }) {
  const C = 2 * Math.PI * 52, col = m.score >= 75 ? 'var(--mint)' : m.score >= 60 ? 'var(--sun)' : 'var(--berry)';
  return `<div class="card col" id="lastResult">
    <div class="fb">
      <svg class="ring" viewBox="0 0 130 130" aria-label="ציון ${m.score}"><circle class="bg" cx="65" cy="65" r="52"/>
        <circle class="fg" id="ringFg" cx="65" cy="65" r="52" stroke="${col}" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 65 65)"/>
        <text x="65" y="74" text-anchor="middle" font-size="34">${m.score}</text></svg>
      <div class="col" style="gap:8px">
        <div>${counts ? starsHTML(m.stars) : '<span class="small muted">תרגול (בלי כוכבים)</span>'} <span class="chip" style="margin-inline-start:8px">+${xp} נק׳</span></div>
        <div class="jcounts"><div><b>${m.cnt.perfect}</b><span>מושלם</span></div><div><b>${m.cnt.good}</b><span>יופי</span></div>
          <div><b>${m.cnt.early}</b><span>מוקדם</span></div><div><b>${m.cnt.late}</b><span>מאוחר</span></div><div><b>${m.cnt.miss}</b><span>פספוס</span></div></div>
      </div>
    </div>
  </div>`;
}
