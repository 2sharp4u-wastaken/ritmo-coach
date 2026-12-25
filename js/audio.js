// Audio engine: AudioContext, microphone + onset worklet, metronome and sound effects, calibration.

export const PROFILES = {
  // Rubber pad: sharp, bright stick transient -> listen above 1.8 kHz, click is a soft low "wood" tone.
  pad:    { filter: { type: 'highpass', freq: 1800 }, clickFreq: 520,  clickType: 'sine',     clickAttack: 0.006 },
  // Pillow/book: dull thud -> listen below 350 Hz, click is a high short tick.
  pillow: { filter: { type: 'lowpass',  freq: 350 },  clickFreq: 2600, clickType: 'sine',     clickAttack: 0.001 },
  // Acoustic kit in a room: loud, every drum from the kick's beater to the cymbals -> only room rumble is cut (150 Hz),
  // a stroke must jump well above the ringing that came before it (rise), the threshold sits lower under the snare
  // so a soft hi-hat still counts (thrFactor), and the click is a bright triangle tick that cuts through the drums.
  // Not tuned on a real kit yet.
  drums:  { filter: { type: 'highpass', freq: 150 },  clickFreq: 2000, clickType: 'triangle', clickAttack: 0.001, rise: 1.4, thrFactor: 0.15 },
};
// the microphone surfaces (an electronic kit is MIDI and has no profile)
export const MIC_SURFACES = ['pad', 'pillow', 'drums'];
export const SURFACE_HE = { pad: 'פד', pillow: 'כרית', drums: 'תופים', kit: 'סנר' };

class Engine {
  constructor() {
    this.ctx = null; this.node = null; this.stream = null; this.micOk = false;
    this.onsetHandlers = new Set(); this.meterHandlers = new Set(); this.midiHandlers = new Set(); this.input = 'mic';
    this.scheduled = []; this.master = null; this.volume = 0.9;
    this.profile = PROFILES.pad;
  }
  async init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return this.ctx;
  }
  now() { return this.ctx ? this.ctx.currentTime : 0; }
  setProfile(name) { this.profile = PROFILES[name] || PROFILES.pad; }

  async startMic() {
    await this.init();
    if (this.micOk) return { ok: true };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { ok: false, reason: 'unsupported' };
    if (!window.isSecureContext) return { ok: false, reason: 'insecure' };
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
      });
    } catch (e) {
      return { ok: false, reason: e && e.name === 'NotAllowedError' ? 'denied' : 'nodevice' };
    }
    const dispatch = (m) => {
      if (this.input === 'midi') return; // an electronic kit is connected: its pads are the input, not the room
      if (m.type === 'onset') this.onsetHandlers.forEach(h => h(m));
      else if (m.type === 'meter') this.meterHandlers.forEach(h => h(m));
    };
    const mic = this.ctx.createMediaStreamSource(this.stream);
    this.micSrc = mic; // the pitch tracker (recorder game) listens here too
    // 1) audio-thread detector (precise, normal case)
    try {
      const url = window.__WORKLET_SRC
        ? URL.createObjectURL(new Blob([window.__WORKLET_SRC], { type: 'application/javascript' }))
        : new URL('../onset-worklet.js', import.meta.url);
      if (!this.workletLoaded) { await this.ctx.audioWorklet.addModule(url); this.workletLoaded = true; }
      this.node = new AudioWorkletNode(this.ctx, 'onset-detector', { numberOfInputs: 1, numberOfOutputs: 0 });
      this.node.port.onmessage = e => dispatch(e.data);
      mic.connect(this.node);
      this.mode = 'worklet';
    } catch (e) {
      // 2) fallback: same detector on the main thread (worklets are blocked when opened from disk)
      try {
        const code = window.__WORKLET_SRC || await (await fetch(new URL('../onset-worklet.js', import.meta.url))).text();
        const Core = new Function(code + '\n;return DetectorCore;')();
        const size = 512, core = new Core(this.ctx.sampleRate, dispatch);
        const sp = this.ctx.createScriptProcessor(size, 1, 1), mute = this.ctx.createGain(); mute.gain.value = 0;
        sp.onaudioprocess = ev => core.process(ev.inputBuffer.getChannelData(0), ev.playbackTime - size / this.ctx.sampleRate);
        mic.connect(sp); sp.connect(mute); mute.connect(this.ctx.destination);
        this.core = core; this.sp = sp; this.mode = 'main';
      } catch (e2) { return { ok: false, reason: 'worklet' }; }
    }
    this.micOk = true;
    return { ok: true };
  }
  // Turns the microphone fully off (the browser's recording indicator goes away); startMic() turns it on again.
  stopMic() {
    try { if (this.stream) this.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { if (this.micSrc) this.micSrc.disconnect(); } catch (e) {}
    try { if (this.node) { this.node.disconnect(); this.node.port.onmessage = null; } } catch (e) {}
    try { if (this.sp) { this.sp.onaudioprocess = null; this.sp.disconnect(); } } catch (e) {}
    this.stream = this.micSrc = this.node = this.sp = this.core = null; this.micOk = false;
  }
  // ---------- electronic drum kit (USB-MIDI, e.g. Alesis Surge) ----------
  // Each pad sends a note with its velocity; a hit becomes the same 'onset' event the microphone gives,
  // plus which drum it was. Needs Web MIDI: Chrome or Edge on a computer.
  // ---------- the computer's keyboard as a stand-in kit ----------
  // For testing when the kit can't connect: each key sends the note its pad would, through the same path as the kit.
  // Keys go by position (event.code), so they work on a Hebrew layout too. Stays on until the page is reloaded.
  useKeys() {
    this.keys = true;
    if (this.keysHooked) return; this.keysHooked = true;
    window.addEventListener('keydown', e => {
      if (!this.keys || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      const note = KEY_NOTE[e.code]; if (!note) return;
      e.preventDefault();
      if (this.midiStats) this.midiStats.raw++;
      this._midiMsg({ data: [0x90, note, 100], timeStamp: performance.now() });
    });
  }
  async startMidi() {
    await this.init();
    this.input = 'midi';
    if (this.keys) { this.midiStats = this.midiStats || { raw: 0, notes: 0, err: '' }; return { ok: true, names: ['מקלדת המחשב'] }; }
    if (!this.midi) {
      if (!navigator.requestMIDIAccess) return { ok: false, reason: 'nomidi' };
      if (!window.isSecureContext) return { ok: false, reason: 'insecure' };
      try { this.midi = await navigator.requestMIDIAccess(); } catch (e) { return { ok: false, reason: 'mididenied' }; }
      this.rawHandlers = this.rawHandlers || new Set();
      this.midiStats = { raw: 0, notes: 0, err: '' };
      // each step guarded on its own, so a fault in one listener can't stop the hit from reaching the game
      const safe = (f, where) => { try { f(); } catch (err) { this.midiStats.err = `${where}: ${err && err.message || err}`; console.error(err); } };
      const hook = () => { this.midiInputs = [...this.midi.inputs.values()]; this.midiInputs.forEach(i => { i.onmidimessage = e => {
        this.midiStats.raw++;
        this.rawHandlers.forEach(h => safe(() => h(e.data, i.name), 'raw'));
        safe(() => this._midiMsg(e), 'hit');
      }; }); };
      hook(); this.midi.onstatechange = hook;
    }
    this.midiInputs = [...this.midi.inputs.values()];
    if (!this.midiInputs.length) return { ok: false, reason: 'nokit' };
    // Opening a port can fail when another program holds it (on Windows only one program at a time can use a MIDI
    // device, e.g. BFD Player or a DAW); a port that opens is enough.
    const opened = await Promise.all(this.midiInputs.map(i => (i.open ? i.open().then(() => true, () => false) : true)));
    if (!opened.some(Boolean)) return { ok: false, reason: 'midibusy', names: this.midiInputs.map(i => i.name) };
    return { ok: true, names: this.midiInputs.filter((_, k) => opened[k]).map(i => i.name) };
  }
  // every MIDI message from any input, before any filtering: for the parents' "what the browser sees" check
  onRawMidi(fn) { this.rawHandlers = this.rawHandlers || new Set(); this.rawHandlers.add(fn); return () => this.rawHandlers.delete(fn); }
  midiNames() { return this.keys ? ['מקלדת המחשב'] : (this.midiInputs || []).filter(i => i.state !== 'disconnected').map(i => i.name); }
  useMic() { this.input = 'mic'; }
  // how late a hit on the kit lands after the click is scheduled: the speakers' delay, plus the module's few ms
  kitLatency() { return ((this.ctx && (this.ctx.outputLatency || this.ctx.baseLatency)) || 0.01) + 0.004; }
  _midiMsg(e) {
    const [st, note, vel] = e.data || [];
    if ((st & 0xf0) !== 0x90 || !vel) return; // note-on only
    if (this.midiStats) this.midiStats.notes++;
    const drum = drumOf(note), pad = padOf(note);
    this.midiHandlers.forEach(h => { try { h({ note, vel, drum, pad }); } catch (err) { if (this.midiStats) this.midiStats.err = 'handler: ' + (err && err.message || err); console.error(err); } });
    // the splash comes from moving the hi-hat pedal without a stick: never a stroke
    if (drum === 'splash' || this.input !== 'midi' || this.inputOff) return;
    // how long ago the module sent it; a time stamp from another clock (or none) would place the hit far in the past
    let ago = Math.max(0, performance.now() - (e.timeStamp || performance.now())) / 1000;
    if (ago > 0.5) ago = 0;
    // the hi-hat pedal "chick" is passed on too (the left-foot game grades it); hand games skip drum 'pedal'
    const m = { type: 'onset', time: this.now() - ago, peak: vel / 127, drum, pad, note, midi: true };
    this.onsetHandlers.forEach(h => h(m));
    if (drum !== 'pedal') this.meterHandlers.forEach(h => h({ type: 'meter', level: vel / 127 }));
  }
  onMidi(fn) { this.midiHandlers.add(fn); return () => this.midiHandlers.delete(fn); }
  config(c) { if ('enabled' in c) this.inputOff = !c.enabled;
    if (c.filter) c = { rise: this.profile.rise || 0, ...c }; // every profile change sends the filter
    if (this.node) this.node.port.postMessage({ type: 'config', ...c }); else if (this.core) this.core.config(c); }
  onOnset(fn) { this.onsetHandlers.add(fn); return () => this.onsetHandlers.delete(fn); }
  onMeter(fn) { this.meterHandlers.add(fn); return () => this.meterHandlers.delete(fn); }

  // ---------- sounds ----------
  _tone(t, freq, vol, dur, type = 'sine', attack = 0.003, dest = this.master) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.03);
    this.scheduled.push(o);
    return o;
  }
  click(t, strong) {
    const p = this.profile;
    this._tone(t, strong ? p.clickFreq * 1.5 : p.clickFreq, strong ? 0.55 : 0.38, 0.06, p.clickType, p.clickAttack);
  }
  guide(t, hand, accent) { this._tone(t, hand === 'R' ? 880 : 587, accent ? 0.32 : 0.15, 0.08, 'triangle'); }
  burst(t, vol = 0.8) { // broadband click for latency loopback
    const c = this.ctx, len = Math.floor(c.sampleRate * 0.004), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g).connect(this.master); s.start(t);
    this.scheduled.push(s);
  }
  // Synth drum kit for the groove games: 'hat' (closed cymbal), 'snare', 'kick', 'tom1'..'tom3' (high to low),
  // 'pedal' (hi-hat closed by the foot), 'ride', 'crash', 'ohat' (an open hi-hat).
  drum(t, kind, vol = 1, dest = this.master) {
    const c = this.ctx;
    const TOM = { tom1: [230, 150], tom2: [170, 110], tom3: [120, 75] }[kind];
    if (TOM) { // a pitched body that bends down, plus a little stick noise
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(TOM[0], t); o.frequency.exponentialRampToValueAtTime(TOM[1], t + 0.25);
      g.gain.setValueAtTime(0.75 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g).connect(dest); o.start(t); o.stop(t + 0.42); this.scheduled.push(o);
      kind = 'stick'; vol *= 0.35;
    }
    if (kind === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.9 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(dest); o.start(t); o.stop(t + 0.32); this.scheduled.push(o);
      return;
    }
    if (!this.noise) { const len = c.sampleRate * 0.3, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = b; }
    // noise voices: [filter type, frequency, loudness, length]
    const [ft, fq, lv, dur] = {
      hat: ['highpass', 7000, 0.3, 0.05], ohat: ['highpass', 6000, 0.28, 0.32], pedal: ['highpass', 5000, 0.22, 0.035], ride: ['highpass', 5200, 0.22, 0.35],
      crash: ['highpass', 3500, 0.35, 0.9], stick: ['bandpass', 2500, 0.5, 0.03],
    }[kind] || ['bandpass', 1800, 0.7, 0.18];
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = dur > 0.28; f.type = ft; f.frequency.value = fq;
    g.gain.setValueAtTime(lv * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + dur + 0.02); this.scheduled.push(s);
    if (kind === 'ride') this._tone(t, 2400, 0.05 * vol, 0.3, 'sine', 0.001, dest); // the bell-ish ping of a ride
    if (kind === 'snare') this._tone(t, 190, 0.35 * vol, 0.1, 'triangle', 0.001, dest);
  }
  // Backing music (songs and style tracks) goes through its own volume, under the master.
  musicBus() {
    if (!this.music) { this.music = this.ctx.createGain(); this.music.gain.value = 0.7; this.music.connect(this.master); }
    return this.music;
  }
  setMusicVolume(v) { this.musicBus().gain.value = v; }
  // a decoded audio file (the family's own song) through the music volume
  playBuffer(buf, t) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.connect(this.musicBus()); s.start(t); return s; }
  // One synth note by MIDI number: 'bass' (round, low-passed), 'keys' (soft electric piano), 'lead' (a melody voice), 'skank' (short chord stab).
  note(t, midi, dur, voice = 'keys', vol = 0.2) {
    const c = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12), out = this.musicBus(), g = c.createGain();
    const V = { bass: ['sawtooth', 0.008, 520], keys: ['triangle', 0.012, 2600], lead: ['square', 0.02, 1800], skank: ['square', 0.004, 2200] }[voice] || ['triangle', 0.01, 2000];
    const o = c.createOscillator(), lp = c.createBiquadFilter();
    o.type = V[0]; o.frequency.setValueAtTime(f, t); lp.type = 'lowpass'; lp.frequency.value = V[2];
    const end = t + Math.max(0.06, dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + V[1]);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * (voice === 'bass' ? 0.5 : 0.35)), end - 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(lp).connect(g).connect(out); o.start(t); o.stop(end + 0.02); this.scheduled.push(o);
    if (voice === 'keys') { const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(f * 2, t); const g2 = c.createGain(); g2.gain.value = 0.25; o2.connect(g2).connect(g); o2.start(t); o2.stop(end + 0.02); this.scheduled.push(o2); }
  }
  // A soft recorder-like tone for the recorder game's demos (sounding pitch).
  flute(t, freq, dur, vol = 0.35) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sine'; o.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2; g2.gain.value = 0.12;
    lfo.frequency.value = 5; lg.gain.value = freq * 0.004; lfo.connect(lg); lg.connect(o.frequency);
    const end = t + Math.max(0.12, dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    g.gain.setValueAtTime(vol, end - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g); o2.connect(g2).connect(g); g.connect(this.master);
    [o, o2, lfo].forEach(n => { n.start(t); n.stop(end + 0.02); this.scheduled.push(n); });
  }
  sfx(name) {
    if (!this.ctx) return; const t = this.ctx.currentTime + 0.02;
    const seq = {
      win:   [[523, 0], [659, .09], [784, .18], [1047, .27]],
      big:   [[523, 0], [659, .1], [784, .2], [1047, .3], [784, .42], [1047, .52], [1319, .64]],
      soft:  [[660, 0], [880, .1]],
      oops:  [[392, 0], [330, .16]],
      pop:   [[990, 0]],
      count: [[700, 0]],
    }[name] || [];
    seq.forEach(([f, d]) => this._tone(t + d, f, name === 'pop' ? 0.12 : 0.22, 0.2, 'triangle', 0.004));
  }
  stopAll() { this.scheduled.forEach(n => { try { n.stop(); } catch (e) {} }); this.scheduled = []; }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
}
export const audio = new Engine();

// Drum notes. The Alesis Surge module's defaults (its user guide, Pad MIDI Note Numbers) come first, then General MIDI:
// kick 36, snare 38 / rim 40, toms 48 45 43 (rims 50 47 58), tom 4 41 (rim 39), hi-hat 42 46 23, pedal 44,
// splash 21 (the pedal moved without a stick), crash 49 / crash 2 57, ride 51.
const DRUMS = {
  kick: [35, 36], snare: [37, 38, 40], hat: [22, 23, 26, 42, 46], pedal: [44], splash: [21],
  tom: [39, 41, 43, 45, 47, 48, 50, 58], crash: [49, 52, 55, 57], ride: [51, 53, 59],
};
// which tom, high to low (Surge: tom 1 48/50, tom 2 45/47, tom 3 43/58, tom 4 41/39; GM 50 and 48 are the high toms)
const TOMS = { tom1: [48, 50], tom2: [45, 47], tom3: [43, 58], tom4: [39, 41] };
const NOTE_DRUM = {}; Object.entries(DRUMS).forEach(([d, ns]) => ns.forEach(n => NOTE_DRUM[n] = d));
const NOTE_PAD = {}; Object.entries(TOMS).forEach(([d, ns]) => ns.forEach(n => NOTE_PAD[n] = d));
export const drumOf = note => NOTE_DRUM[note] || 'other';
// keyboard stand-in: Space or B bass, F or G snare, H or J hi-hat, C crash, R ride, T Y U toms, V hi-hat pedal
export const KEY_NOTE = { Space: 36, KeyB: 36, KeyF: 38, KeyG: 38, KeyH: 42, KeyJ: 42, KeyC: 49, KeyR: 51, KeyT: 48, KeyY: 45, KeyU: 43, KeyV: 44 };
export const KEYS_HELP = 'רווח = בס · F = סנר · H = היי-האט · C = קראש · R = רייד · T Y U = טומים';
// the pad that was hit: like drumOf, but a tom says which one
export const padOf = note => NOTE_PAD[note] || drumOf(note);
export const DRUM_HE = { kick: 'בס', snare: 'סנר', hat: 'היי-האט', pedal: 'פדל היי-האט', splash: 'ספלאש (פדל)', tom: 'טום', crash: 'קראש', ride: 'רייד', other: 'אחר',
  tom1: 'טום 1', tom2: 'טום 2', tom3: 'טום 3 (פלור)', tom4: 'טום 4' };

// ---------- calibration helpers ----------
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function measureNoise(ms = 1800) {
  audio.config({ filter: audio.profile.filter, meter: true });
  const levels = []; const off = audio.onMeter(m => levels.push(m.level));
  await wait(ms); off();
  levels.sort((a, b) => a - b);
  return { median: levels[Math.floor(levels.length * 0.5)] || 0, p90: levels[Math.floor(levels.length * 0.9)] || 0 };
}

// Collect strokes for N seconds with a provisional threshold. Returns peaks.
export async function collectStrokes(threshold, ms, onStroke) {
  audio.config({ filter: audio.profile.filter, threshold, refractory: 0.12, enabled: true });
  const hits = []; const off = audio.onOnset(o => { hits.push(o); onStroke && onStroke(o, hits.length); });
  await wait(ms); off(); return hits;
}

// Speaker -> mic round trip using broadband bursts (works only without headphones).
export async function loopbackLatency(noiseLevel) {
  await audio.init();
  audio.config({ filter: { type: 'none', freq: 0 }, threshold: Math.max(0.01, noiseLevel * 8), refractory: 0.2, enabled: true });
  const t0 = audio.now() + 0.4, times = [];
  for (let i = 0; i < 8; i++) { const t = t0 + i * 0.45; times.push(t); audio.burst(t, 0.9); }
  const hits = []; const off = audio.onOnset(o => hits.push(o));
  await wait((0.4 + 8 * 0.45 + 0.6) * 1000); off();
  const lags = [];
  times.forEach(t => { const h = hits.find(x => x.time >= t && x.time < t + 0.4); if (h) lags.push(h.time - t); });
  audio.config({ filter: audio.profile.filter });
  if (lags.length < 5) return null;
  const m = median(lags), mad = median(lags.map(x => Math.abs(x - m)));
  if (mad > 0.012) return null;
  return m;
}

// Fallback: child plays along with clicks; median offset becomes the latency.
export async function tapLatency(threshold, onStroke) {
  await audio.init();
  audio.config({ filter: audio.profile.filter, threshold, refractory: 0.25, enabled: true });
  const bpm = 80, iv = 60 / bpm, t0 = audio.now() + 0.6, n = 16, times = [];
  for (let i = 0; i < n; i++) { const t = t0 + i * iv; times.push(t); audio.click(t, i % 4 === 0); }
  const hits = []; const off = audio.onOnset(o => { hits.push(o); onStroke && onStroke(o); });
  await wait((0.6 + n * iv + 0.5) * 1000); off();
  const offs = [];
  times.slice(4).forEach(t => { let best = null, bd = 1; hits.forEach(h => { const d = h.time - t; if (Math.abs(d) < bd) { bd = Math.abs(d); best = d; } }); if (best != null && Math.abs(best) < iv * 0.45) offs.push(best); });
  if (offs.length < 6) return null;
  return Math.max(0, median(offs));
}

// How loud our own metronome click looks to the detector (for gating when no headphones).
export async function measureClickBleed(threshold, latency) {
  await audio.init();
  audio.config({ filter: audio.profile.filter, threshold: threshold * 0.5, refractory: 0.1, enabled: true });
  const t0 = audio.now() + 0.4, times = [];
  for (let i = 0; i < 6; i++) { const t = t0 + i * 0.5; times.push(t); audio.click(t, i % 2 === 0); }
  const hits = []; const off = audio.onOnset(o => hits.push(o));
  await wait((0.4 + 6 * 0.5 + 0.4) * 1000); off();
  let mx = 0;
  times.forEach(t => hits.forEach(h => { if (Math.abs(h.time - (t + latency)) < 0.03) mx = Math.max(mx, h.peak); }));
  audio.config({ threshold });
  return mx;
}
