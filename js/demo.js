// ?demo in the address: on a device with no set-up players yet, makes one sample player with some progress,
// so the screens can be looked at without the microphone setup. It never changes or removes existing players.
import * as store from './store.js';
import { SKILLS } from './curriculum.js';

export function seedDemo() {
  if (!new URLSearchParams(location.search).has('demo') || store.all().some(x => x.onboarded)) return false;
  const p = store.create('דמו', '🦊');
  Object.assign(p.settings, { lefty: false, goal: 'lessons', music: 'rock', sessionMin: 10, voice: false, openAll: true });
  p.calib.pad = { threshold: 0.02, noise: 0, hitLevel: 0, latency: 0.08, bleed: 0, method: 'skipped', ts: Date.now() };
  p.onboarded = true;
  const now = Date.now(), DAY = 86400000;
  SKILLS.slice(0, 4).forEach((s, i) => {
    const st = store.skillState(p, s.id), ts = now - (4 - i) * DAY;
    Object.assign(st, { mastered: true, masteredTs: ts, lastTs: ts, strength: 0.9, rounds: 5, bpm: s.target, best: s.target, tests: [{ ts, bpm: s.target, score: 86, pass: true }] });
  });
  p.skillIdx = 4;
  for (let d = 0; d < 5; d++) {
    p.days[store.dayKey(new Date(now - d * DAY))] = [540, 720, 0, 300, 660][d];
    for (let r = 0; r < 3; r++) store.addRound(p, { ts: now - d * DAY - r * 600000, skill: 'dbl1', bpm: 60, score: 62 + 8 * r, weak: r ? ['double'] : ['rush', 'double'], kind: 'lesson' });
  }
  p.streak = 2; p.lastSessionDay = store.dayKey(); p.xp = 420;
  store.save();
  return true;
}
