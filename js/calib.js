// Microphone setup and calibration flow (first run, new surface, or from the parents' area).
import { audio, measureNoise, loopbackLatency, tapLatency, measureClickBleed, DRUM_HE, SURFACE_HE, drumOf, padOf, KEYS_HELP } from './audio.js';
import { APP_VERSION } from './version.js';
import { render, coachHTML, say, $, sleep, esc, mood, toast } from './ui.js';
import * as store from './store.js';
import { device } from './device.js';
export { device };

// ---------- Bluetooth ----------
// Bluetooth speakers and headphones play the sound a fifth of a second late or more, so a drummer who plays with what
// they hear looks late. The browser rarely says so outright: a big output delay (Chrome) or a device name gives it away.
export const BT_SHORT = 'רמקול או אוזניות בלוטות׳ משמיעים את הצליל באיחור. עדיף אוזניות עם חוט או הרמקול של המכשיר.';
export const BT_TIP = 'רמקול או אוזניות בלוטות׳ משמיעים את הצליל באיחור, ואז נראה שהמתופף מאחר. עדיף אוזניות עם חוט או הרמקול של המכשיר. אם אין ברירה, כיילו מחדש מאזור ההורים כשהבלוטות׳ מחובר.';
const BT_NAME = /bluetooth|airpods|buds|hands-free|\bbt\b/i;
export async function btSuspect() {
  const out = audio.ctx ? (audio.ctx.outputLatency || 0) : 0;
  if (out > 0.1) return true;
  try {
    const devs = await navigator.mediaDevices.enumerateDevices();
    return devs.some(d => d.deviceId === 'default' && BT_NAME.test(d.label || ''));
  } catch { return false; }
}
// a short line where it matters; it turns into a clear warning when Bluetooth seems to be in use
export const btSlotHTML = () => `<div id="btSlot"><p class="muted small">🎧 ${BT_SHORT}</p></div>`;
export async function fillBtSlot() {
  if (!await btSuspect()) return false;
  const el = document.getElementById('btSlot');
  if (el) el.innerHTML = `<div class="notice small"><b>נראה שהצליל יוצא דרך בלוטות׳.</b> ${BT_TIP}</div>`;
  return true;
}

const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

const DENIED = {
  ios: 'הגישה למיקרופון נחסמה. ב-Safari: לחצו על aA בשורת הכתובת, בחרו "הגדרות אתר", ואז "מיקרופון" ← "אפשר". אחר כך רעננו את הדף. אם ריתמו פתוח מאייקון במסך הבית: סגרו אותו לגמרי ופתחו שוב.',
  android: 'הגישה למיקרופון נחסמה. ב-Chrome: לחצו על הסמל שמשמאל לכתובת, בחרו "הרשאות" ← "מיקרופון" ← "אפשר", ורעננו את הדף.',
  desktop: 'הגישה למיקרופון נחסמה. לחצו על סמל המנעול או ההגדרות ליד הכתובת, אפשרו "מיקרופון" ורעננו את הדף.',
};
const NODEVICE = {
  ios: 'המיקרופון לא זמין. בדקו שאין שיחה פעילה או אפליקציה אחרת שמקליטה, וש-Safari מורשה להשתמש במיקרופון (הגדרות ← אפליקציות ← Safari ← מיקרופון).',
  android: 'המיקרופון לא זמין. בדקו שאין שיחה פעילה או אפליקציה אחרת שמקליטה, ונסו שוב.',
  desktop: 'לא נמצא מיקרופון. בדקו שהמיקרופון מחובר, שאף אפליקציה אחרת (למשל שיחת וידאו) לא משתמשת בו, ושהמחשב מרשה לדפדפן להשתמש בו.',
};
export function micErrorHTML(reason) {
  const dev = device();
  const msg = {
    denied: DENIED[dev],
    insecure: 'הדפדפן מאפשר מיקרופון רק באתר מאובטח (https) או ב-localhost. פתחו את האפליקציה מהכתובת המאובטחת שלה.',
    unsupported: 'הדפדפן הזה לא תומך בהקלטה. נסו Chrome, Safari או Edge מעודכנים.',
    nodevice: NODEVICE[dev],
    worklet: 'הדפדפן לא הצליח לטעון את מנוע ההאזנה. נסו לעדכן את הדפדפן.',
    nomidi: dev === 'desktop' ? 'הדפדפן הזה לא תומך בחיבור לתופים חשמליים (MIDI). פתחו את ריתמו ב-Chrome או Edge (Safari לא תומך).' : 'בטלפון ובטאבלט אי אפשר לחבר תופים חשמליים. פתחו את ריתמו ב-Chrome או Edge במחשב, או בחרו "מיקרופון במקום" והניחו את המכשיר ליד התופים.',
    mididenied: 'הגישה לתופים נחסמה. בהגדרות האתר (סמל המנעול ליד הכתובת) אפשרו "מכשירי MIDI" ורעננו את הדף.',
    nokit: 'הדפדפן לא רואה תופים. חברו את מודול התופים למחשב בכבל USB, הדליקו אותו, ולחצו שוב. אם המודול חובר אחרי שהדף נפתח, רעננו את הדף. תוכנה אחרת שרואה את התופים (למשל BFD Player) לא מספיקה: גם הדפדפן צריך לראות אותם.',
    midibusy: 'הדפדפן רואה את התופים, אבל תוכנה אחרת תופסת אותם. ב-Windows רק תוכנה אחת יכולה להשתמש בתופים בכל רגע: סגרו את BFD Player (או כל תוכנת תופים אחרת), ולחצו שוב.',
  }[reason] || 'משהו השתבש עם המיקרופון.';
  const keys = ['nokit', 'midibusy', 'mididenied', 'nomidi'].includes(reason) && device() === 'desktop';
  return `<div class="notice err"><b>להורים:</b> ${esc(msg)}</div>${keys ? `<div class="col" style="gap:6px"><button class="btn" data-usekeys>⌨️ לבדוק עם מקלדת המחשב במקום תופים</button><span class="small muted">${esc(KEYS_HELP)}</span></div>` : ''}`;
}
// the keyboard stand-in: turn it on, then go back the way the screen offers, so the next try starts with it
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-usekeys]'); if (!b) return;
  audio.useKeys();
  toast('המקלדת משמשת עכשיו כתופים, עד שמרעננים את הדף. ' + KEYS_HELP, 6000);
  const card = b.closest('.card') || document;
  const go = card.querySelector('#retry, #back, #back2'); if (go && go !== b) go.click();
});

// ---------- what the browser sees of the electronic kit ----------
// For parents when the kit won't connect: the browser, MIDI support and permission, every MIDI input with its state,
// and every message that arrives (raw, before Ritmo filters it), so a screenshot shows where it breaks.
function browserName() {
  const ua = navigator.userAgent || '';
  if (/Edg\//.test(ua)) return 'Edge'; if (/OPR\//.test(ua)) return 'Opera'; if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Chrome\//.test(ua)) return 'Chrome'; if (/Safari\//.test(ua)) return 'Safari'; return 'דפדפן לא מוכר';
}
function osName() {
  const ua = navigator.userAgent || '';
  return /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac') : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
}
const hex = d => [...d].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
export function describeMidi(d) {
  const st = d[0] & 0xf0, ch = (d[0] & 0x0f) + 1;
  if (st === 0x90 && d[2]) return `מכה: תו ${d[1]}, עוצמה ${d[2]}, ערוץ ${ch}`;
  if (st === 0x80 || st === 0x90) return `שחרור תו ${d[1]}`;
  if (st === 0xa0) return `לחץ על תו ${d[1]} (aftertouch)`;
  if (st === 0xb0) return `בקר ${d[1]} = ${d[2]}${d[1] === 4 ? ' (פדל היי-האט)' : ''}`;
  if (d[0] === 0xf8 || d[0] === 0xfe) return 'שעון / סימן חיים';
  return 'הודעה אחרת';
}
export async function kitDiag(el) {
  if (!el) return () => {};
  const perm = await (navigator.permissions ? navigator.permissions.query({ name: 'midi' }).then(x => x.state, () => '?') : Promise.resolve('?'));
  const ins = audio.midi ? [...audio.midi.inputs.values()] : [];
  const line = (k, v, ok) => `<div class="row small" style="gap:6px"><span>${ok === true ? '✓' : ok === false ? '✗' : '·'}</span><b>${k}:</b><span dir="ltr">${esc(String(v))}</span></div>`;
  el.innerHTML = `<div class="card col kitdiag"><h3>🔎 מה הדפדפן רואה</h3>
    ${line('דפדפן', `${browserName()} · ${osName()}`, ['Chrome', 'Edge', 'Opera'].includes(browserName()) && /Mac|Windows|Linux/.test(osName()))}
    ${line('תמיכה ב-MIDI', navigator.requestMIDIAccess ? 'יש' : 'אין', !!navigator.requestMIDIAccess)}
    ${line('אתר מאובטח', window.isSecureContext ? 'כן' : 'לא', window.isSecureContext)}
    ${line('הרשאה למכשירי MIDI', { granted: 'אושרה', denied: 'נחסמה', prompt: 'עוד לא נשאלה' }[perm] || 'לא ידוע', perm === 'granted' ? true : perm === 'denied' ? false : null)}
    ${line('מכשירי MIDI', ins.length ? ins.map(i => `${i.name}${i.manufacturer ? ` (${i.manufacturer})` : ''} · ${i.state === 'connected' ? 'מחובר' : 'מנותק'} · ${i.connection === 'open' ? 'פתוח' : i.connection === 'pending' ? 'ממתין' : 'סגור'}`).join(' | ') : 'אין', ins.length > 0)}
    ${line('מכות שריתמו קיבל', `${(audio.midiStats || {}).notes || 0} מתוך ${(audio.midiStats || {}).raw || 0} הודעות`, null)}
    ${(audio.midiStats || {}).err ? line('שגיאה', audio.midiStats.err, false) : ''}
    <p class="small"><b>הודעות שהגיעו:</b> <span class="tnum" id="kdN">0</span>. הכו על כמה תופים.</p>
    <div class="kitlog" id="kdLog" dir="ltr"></div>
    <p class="muted small">אם יש מכשיר אבל לא מגיעות הודעות: בדקו שהמודול שולח MIDI בכבל ה-USB (ולא רק אודיו), ושתוכנה אחרת לא תופסת אותו. צילום מסך של החלון הזה יעזור לנו להבין מה קורה.</p></div>`;
  let n = 0;
  const off = audio.onRawMidi((d, name) => {
    if (!document.contains(el)) { off(); return; }
    if (d[0] === 0xf8 || d[0] === 0xfe) return; // clock and keep-alive: too many to list
    n++; const N = el.querySelector('#kdN'); if (N) N.textContent = n;
    const log = el.querySelector('#kdLog'); if (!log) return;
    log.insertAdjacentHTML('afterbegin', `<div><span class="tnum">${hex(d)}</span> <span class="muted">${esc(name)}</span> · <span dir="rtl">${esc(describeMidi(d))}</span></div>`);
    while (log.children.length > 8) log.lastChild.remove();
  });
  return off;
}

// Opens the drummer's input: the electronic kit over MIDI, or the microphone.
export async function ensureMic(p) {
  if (p && p.settings.surface === 'kit') return audio.startMidi();
  audio.useMic();
  return audio.startMic();
}

export function applyCalib(p) {
  audio.setProfile(p.settings.surface);
  audio.setVolume(p.settings.volume ?? 0.9);
  const c = store.calib(p);
  audio.config({ filter: audio.profile.filter, threshold: c ? c.threshold : 0.02, enabled: true, meter: true });
}

function meterUI(thr) {
  return `<div class="meter" id="meter"><i id="meterFill"></i>${thr ? `<span class="thr" style="left:${Math.min(98, thr)}%"></span>` : ''}</div>`;
}
function bindMeter(scale) {
  const fill = $('#meterFill');
  return audio.onMeter(m => { if (fill) fill.style.width = Math.min(100, (m.level / scale) * 100) + '%'; });
}
const shell = (inner) => render(`
  <div class="row"><h2 class="grow">כיול המיקרופון</h2></div>
  ${coachHTML('')}
  <div class="card col" id="calBody">${inner}</div>`);

// Skipped calibration: typical values, so practice can start right away. The metronome's own echo
// is still learned during each round's count-in (see Grader.learnEcho).
async function skipCalibration(p) {
  const mic = await ensureMic(p);
  if (!mic.ok) return false;
  p.calib[p.settings.surface] = { threshold: 0.02, noise: 0, hitLevel: 0, latency: 0.08, bleed: 0, method: 'skipped', ts: Date.now() };
  store.save(); applyCalib(p);
  toast('דילגנו על הכיול. אפשר לכייל מאזור ההורים.');
  return true;
}

// After setup: the child plays a few strokes and sees each one heard, so a parent knows it works before leaving.
// Resolves 'ok', 'recal' or 'skip'.
export async function guidedCheck(p, need = 3) {
  const kit = p.settings.surface === 'kit';
  applyCalib(p); audio.config({ refractory: 0.15, enabled: true });
  render(`${coachHTML('')}<div class="card col center"><h3>בדיקה אחרונה</h3>
    <p>${kit ? 'תכה על כל תוף שתרצה, שלוש פעמים.' : `תכה ${need} מכות על ה${p.settings.surface === 'drums' ? 'סנר' : SURFACE_HE[p.settings.surface]}. כל מכה שאני שומע מדליקה עיגול.`}</p>
    <div class="hitdots" id="dots">${'<span></span>'.repeat(need)}</div><p class="small" id="ckDrum">&nbsp;</p>
    <p class="muted small" id="ckMsg">מקשיב...</p>${kit ? '<p class="muted small tnum" id="ckStats" dir="rtl"></p>' : ''}
    <div class="row" style="justify-content:center" id="ckBtns" hidden>${kit ? '' : '<button class="btn" id="ckRecal">כיול מחדש</button>'}<button class="btn" id="ckRetry">נסה שוב</button><button class="btn quiet" id="ckSkip">להמשיך בכל זאת</button></div></div><div id="ckDiag"></div>`);
  say(kit ? 'בדיקה אחרונה: תכה על תוף שלוש פעמים.' : `בדיקה אחרונה: תכה ${need} מכות, ואני אראה לך שאני שומע.`);
  // One listener for the whole check. On an electronic kit it counts every pad hit straight from the kit (the MIDI note
  // itself, not the timing path), and it keeps listening after a miss: hits that come in then still pass the check.
  let n = 0, onDone = null;
  const hit = label => {
    const d = $('#dots'); if (d && d.children[n]) d.children[n].classList.add('on'); n++;
    if (label && $('#ckDrum')) $('#ckDrum').textContent = label;
    if (n >= need && onDone) onDone();
  };
  // On the kit a hit counts from the raw message itself (a note-on with a velocity), so nothing later in the chain can
  // drop it; the line under the dots shows what came in, for a screenshot if it still fails.
  let raw = 0;
  const stats = () => { const el = $('#ckStats'); if (!el) return; const st = audio.midiStats || {};
    el.textContent = `הודעות מהתופים: ${raw} · מכות שנספרו: ${n} · גרסה ${APP_VERSION}${st.err ? ` · שגיאה: ${st.err}` : ''}`; };
  const off = kit
    ? audio.onRawMidi(d => { raw++; const note = d[1], vel = d[2];
        if ((d[0] & 0xf0) === 0x90 && vel && drumOf(note) !== 'splash') hit(DRUM_HE[padOf(note)] || DRUM_HE[drumOf(note)] || ''); stats(); })
    : audio.onOnset(() => hit(''));
  stats();
  const heard = await new Promise(res => { onDone = () => { clearTimeout(t); res(true); }; const t = setTimeout(() => res(false), kit ? 30000 : 12000); });
  const pass = async () => { off(); mood('cheer'); audio.sfx('soft'); $('#ckMsg').textContent = 'שומע אותך מצוין ✓'; $('#ckBtns').hidden = true; await say('שומע אותך מצוין!'); mood(null); return 'ok'; };
  if (heard) return pass();
  $('#ckMsg').textContent = n ? `שמעתי רק ${n} מכות.` : 'לא שמעתי אף מכה.';
  $('#ckBtns').hidden = false;
  say(kit ? 'לא שמעתי את התופים. בדקו שהמודול דלוק ומחובר בכבל.' : 'לא שמעתי מספיק. אולי המיקרופון מכוסה, או שהמכשיר רחוק מדי.');
  if (!kit) $('#ckMsg').textContent += ' נסו לקרב את המכשיר, לבדוק שהמיקרופון לא מכוסה, או לכייל מחדש.';
  const diagOff = kit ? await kitDiag($('#ckDiag')) : null; // the kit connected but no hits came: show what arrives
  const a = await new Promise(res => {
    onDone = () => res('heard'); if (n >= need) res('heard');
    $('#ckRetry').onclick = () => res('retry'); $('#ckSkip').onclick = () => res('skip'); if ($('#ckRecal')) $('#ckRecal').onclick = () => res('recal');
  });
  if (diagOff) diagOff();
  if (a === 'heard') { $('#ckDiag').innerHTML = ''; return pass(); }
  off();
  if (a === 'retry') return guidedCheck(p, need);
  return a;
}

// Full calibration. Returns true when saved.
export async function calibrationFlow(p, { fromParents = false } = {}) {
  if (p.settings.surface === 'kit') return true; // nothing to calibrate on an electronic kit
  const surf = p.settings.surface, isPad = surf === 'pad', drums = surf === 'drums', name = SURFACE_HE[surf] || 'פד';
  shell(`<p>${drums ? 'הניחו את הטלפון או המחשב שניים-שלושה מטרים מהתופים, מול הסנר ולא צמוד למצילות. מכשיר צמוד לתופים שומע מכות חזקות מדי ומתבלבל.' : `הניחו את הטלפון או המחשב על השולחן, בערך מטר מה${name}, במקום שקט.`}</p>
    ${drums && !p.settings.headphones ? '<p class="small notice">תופים אמיתיים חזקים מהטיק-טק. עם אוזניות (עם חוט) הילד ישמע את הטיק, והמיקרופון לא ישמע אותו.</p>' : ''}
    <p class="muted small">${p.settings.headphones ? 'אוזניות מחוברות: נכייל עם תיפוף יחד עם הטיק.' : 'בלי אוזניות: הרמקול צריך להיות פתוח בעוצמה בינונית.'}</p>
    ${btSlotHTML()}
    <div class="row"><button class="btn primary" id="go">מתחילים</button><button class="btn quiet" id="skip">דילוג על הכיול</button></div>
    <p class="muted small">אפשר לדלג ולכייל מאוחר יותר מאזור ההורים. בלי כיול הבדיקה פחות מדויקת.</p>`);
  fillBtSlot();
  say(`עכשיו אני לומד איך נשמע${drums ? 'ים התופים' : ` ה${name}`} שלך. זה לוקח דקה.`);
  if (await new Promise(r => { $('#go').onclick = () => r(false); $('#skip').onclick = () => r(true); })) return skipCalibration(p);
  const mic = await ensureMic(p);
  if (!mic.ok) { $('#calBody').innerHTML = micErrorHTML(mic.reason) + `<button class="btn" id="retry">נסו שוב</button>`; say('אני לא שומע את המיקרופון. בקש עזרה מאבא או אמא.'); await new Promise(r => $('#retry').onclick = r); return calibrationFlow(p, { fromParents }); }
  audio.setProfile(surf);

  // 1. silence
  $('#calBody').innerHTML = `<h3>שלב 1: שקט</h3><p>לא מתופפים. רק מקשיבים לשקט.</p>${meterUI()}`;
  await say('שלב ראשון: שקט לגמרי, אני מקשיב לחדר.');
  const offM = bindMeter(0.05);
  const noise = await measureNoise(2200);

  // 2. strokes
  let thr0 = Math.max(noise.p90 * 3, 0.003), peaks = [];
  for (let attempt = 0; attempt < 3 && peaks.length < 5; attempt++) {
    $('#calBody').innerHTML = `<h3>שלב 2: שמונה מכות</h3><p>תכה 8 מכות רגילות${drums ? ' על הסנר' : ''}, לאט, אחת אחרי השנייה. כמו שאתה מתופף בדרך כלל.</p>
      <div class="hitdots" id="dots">${'<span></span>'.repeat(8)}</div>${meterUI()}`;
    const offA = bindMeter(0.25);
    await say(attempt ? 'בוא ננסה שוב. שמונה מכות, קצת יותר חזק.' : `שלב שני: תכה שמונה מכות רגילות${drums ? ' על הסנר' : ''}, לאט.`);
    audio.config({ filter: audio.profile.filter, threshold: thr0, refractory: 0.15, enabled: true });
    peaks = [];
    await new Promise(res => {
      const off = audio.onOnset(o => { peaks.push(o.peak); const d = $('#dots'); if (d && d.children[peaks.length - 1]) d.children[peaks.length - 1].classList.add('on'); if (peaks.length >= 8) { off(); clearTimeout(to); setTimeout(res, 300); } });
      const to = setTimeout(() => { off(); res(); }, 14000);
    });
    offA();
    if (peaks.length < 5) thr0 *= 0.5;
  }
  offM();
  if (peaks.length < 5) {
    $('#calBody').innerHTML = `<div class="notice err">לא הצלחתי לשמוע מספיק מכות. ${drums ? 'בדקו שהמיקרופון לא מכוסה ושהמכשיר מול הסנר, והכו בסנר מכות ברורות.' : `נסו לקרב את המכשיר, לבדוק שהמיקרופון לא מכוסה, או לעבור ל${isPad ? 'פד' : 'משטח'} אחר.`}</div><div class="row"><button class="btn" id="retry">נסו שוב</button><button class="btn quiet" id="skip">דילוג על הכיול</button></div>`;
    await say('לא שמעתי מספיק מכות. בוא ננסה שוב.');
    if (await new Promise(r => { $('#retry').onclick = () => r(false); $('#skip').onclick = () => r(true); })) return skipCalibration(p);
    return calibrationFlow(p, { fromParents });
  }
  const mp = med(peaks);
  // on an acoustic kit the snare sets the level, and a soft hi-hat must still count: a lower share of it
  const threshold = Math.max(noise.p90 * 2.5, mp * (audio.profile.thrFactor || 0.22), 0.002);
  const quiet = mp < noise.p90 * 4;

  // 3. latency
  let latency = null, method = 'loopback';
  if (!p.settings.headphones) {
    $('#calBody').innerHTML = `<h3>שלב 3: כיוון זמנים</h3><p>שקט רגע. אני משמיע כמה צלילים ומקשיב לעצמי.</p>`;
    await say('שלב שלישי: שקט רגע, אני מקשיב לעצמי.');
    latency = await loopbackLatency(noise.p90);
  }
  if (latency == null) {
    method = 'tap';
    $('#calBody').innerHTML = `<h3>שלב 3: מתופפים עם הטיק</h3><p>תכה בדיוק יחד עם הטיק-טק. 16 טיקים.</p><div class="hitdots" id="dots">${'<span></span>'.repeat(16)}</div>`;
    await say('עכשיו תכה בדיוק יחד עם הטיק-טק, ששה עשר פעמים.');
    let i = 0;
    latency = await tapLatency(threshold, () => { const d = $('#dots'); if (d && d.children[i]) d.children[i++].classList.add('on'); });
    if (latency == null) { latency = 0.08; method = 'default'; toast('לא הצלחתי למדוד, השתמשתי בערך רגיל'); }
  }

  // 4. click bleed (only matters without headphones)
  let bleed = 0;
  if (!p.settings.headphones) { bleed = await measureClickBleed(threshold, latency); }

  p.calib[surf] = { threshold, noise: noise.p90, hitLevel: mp, latency, bleed, method, ts: Date.now() };
  store.save();
  applyCalib(p);

  mood('cheer');
  $('#calBody').innerHTML = `<h3>הכיול הושלם ✓</h3>
    ${quiet ? '<div class="notice">המכות נשמעות חלש יחסית לרעש בחדר. מקום שקט יותר או מכשיר קרוב יותר ישפרו את הבדיקה.</div>' : ''}
    ${latency > 0.15 ? `<div class="notice">העיכוב שנמדד גבוה. כך זה נראה כשהצליל יוצא דרך רמקול או אוזניות בלוטות׳. ${BT_TIP}</div>` : ''}
    ${bleed > threshold * 2.5 ? '<div class="notice">המיקרופון שומע את הטיק-טק חזק. מומלץ אוזניות, או להנמיך את עוצמת הרמקול.</div>' : ''}
    <p class="muted small tnum">עיכוב נמדד: ${Math.round(latency * 1000)} מ"ש (${method === 'loopback' ? 'אוטומטי' : method === 'tap' ? 'לפי תיפוף' : 'ערך ברירת מחדל'})</p>
    <button class="btn primary" id="done">${fromParents ? 'חזרה' : 'המשך'}</button>`;
  say('מעולה! עכשיו אני יודע בדיוק איך אתה נשמע.', { mood: 'cheer' });
  await new Promise(r => $('#done').onclick = r);
  return true;
}
