// The parents' weekly summary, per child: minutes on each day, skills passed, the most common mistake.
// Weeks run Sunday to Saturday, as in Israel. Pure data, no DOM, so it is tested in node.
import { SKILLS } from './curriculum.js';
import { dayKey } from './store.js';

const DAY = 86400000;
export const DAY_NAMES = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

// Sunday 00:00 of the week that holds `d`, moved by `offset` weeks (-1 = last week)
export function weekStart(d = new Date(), offset = 0) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() + 7 * offset);
  return s;
}

export function weeklySummary(p, start = weekStart()) {
  const from = start.getTime(), to = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7).getTime();
  const inWeek = ts => ts >= from && ts < to;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { key: dayKey(d), name: DAY_NAMES[i], date: d, sec: (p.days || {})[dayKey(d)] || 0 };
  });
  const totalSec = days.reduce((a, d) => a + d.sec, 0);
  const rounds = (p.rounds || []).filter(r => inWeek(r.ts));
  const avg = rounds.length ? Math.round(rounds.reduce((a, r) => a + r.score, 0) / rounds.length) : null;

  // skills passed this week: a passed test on the coach's path
  const passed = [];
  SKILLS.forEach(s => {
    const st = (p.skills || {})[s.id];
    const t = st && (st.tests || []).find(x => x.pass && inWeek(x.ts));
    if (t) passed.push({ id: s.id, title: s.title, ts: t.ts });
  });
  // reading belts earned this week count as passed too
  Object.entries(p.readBelts || {}).forEach(([id, b], i) => { if (b.earned && inWeek(b.earned)) passed.push({ id, title: `חגורת קריאה ${+id.slice(1)}`, ts: b.earned }); });
  passed.sort((a, b) => a.ts - b.ts);
  const failedTests = SKILLS.reduce((a, s) => a + (((p.skills || {})[s.id]?.tests || []).filter(x => !x.pass && inWeek(x.ts)).length), 0);

  // the mistake named most often in this week's rounds
  const tally = {};
  rounds.forEach(r => (r.weak || []).forEach(w => tally[w] = (tally[w] || 0) + 1));
  const ranked = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  const topMistake = ranked.length ? { key: ranked[0][0], rounds: ranked[0][1], share: ranked[0][1] / rounds.length } : null;

  // what was played: coach rounds versus each game, free practice by its own log
  const KIND_GROUP = { lesson: 'coach', test: 'coach', review: 'coach', warmup: 'coach', remedial: 'coach', challenge: 'coach', practice: 'coach',
    beat: 'beats', limb: 'limbs', fill: 'fills', foot: 'feet', recorder: 'recorder', rud: 'rudiments', song: 'songs', readtest: 'reading', linear: 'linear', pos16: 'pos16', g16: 'g16', adv: 'adv', read: 'reading' };
  const played = {};
  rounds.forEach(r => { const g = KIND_GROUP[r.kind] || 'other'; played[g] = (played[g] || 0) + 1; });
  const free = (p.free || []).filter(f => inWeek(f.ts));
  const freeSec = free.reduce((a, f) => a + f.dur, 0);

  return {
    from: start, days, totalSec, activeDays: days.filter(d => d.sec >= 60).length, goalDays: days.filter(d => d.sec >= (p.settings?.sessionMin || 10) * 60).length,
    rounds: rounds.length, avg, passed, failedTests, topMistake, played, freeSessions: free.length, freeSec,
  };
}
