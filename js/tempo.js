// Free practice helpers with no browser dependency (tested in node).
export const BPM_MIN = 40, BPM_MAX = 200;
export const TIMER_OPTS = [0, 2, 5, 10, 15]; // minutes; 0 = no limit
export const clampBpm = b => Math.max(BPM_MIN, Math.min(BPM_MAX, Math.round(b)));
// a stroke counts as "on the beat" this close to a click (seconds); the metronome is the only reference
export const ON_BEAT = 0.045;
// Tap tempo: the median gap of the last few taps, ignoring a pause longer than 2 s.
export function tapTempo(times) {
  const gaps = [];
  for (let i = times.length - 1; i > 0 && gaps.length < 5; i--) { const g = times[i] - times[i - 1]; if (g > 2) break; gaps.push(g); }
  if (gaps.length < 2) return null;
  gaps.sort((a, b) => a - b);
  return clampBpm(60 / gaps[gaps.length >> 1]);
}
export function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }

// Gap metronome: `on` bars with the click, then `off` silent bars, over and over (off = 0: always clicking).
// Beat 1 may be accented; single beats of the bar may be muted. Returns what to do on beat number `beat` (from 0).
export const GAP_OPTS = [[0, 0], [1, 1], [2, 2], [4, 4], [2, 1]];
export function clickPlan(beat, { on = 0, off = 0, accent = true, mute = [] } = {}) {
  const bar = Math.floor(beat / 4), n = ((beat % 4) + 4) % 4;
  const silentBar = off > 0 && on > 0 && bar % (on + off) >= on;
  return { n, bar, silentBar, sound: !silentBar && !mute[n], strong: accent && n === 0 };
}
