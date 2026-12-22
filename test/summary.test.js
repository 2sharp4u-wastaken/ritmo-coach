// Weekly summary tests: Sunday-to-Saturday weeks, minutes per day, skills passed, the most common mistake.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { weeklySummary, weekStart } from '../js/summary.js';

store.load();
// Wednesday Dec 23, 2026 at noon, local time
const WED = new Date(2026, 11, 23, 12);
const at = (d, h = 17) => new Date(2026, 11, d, h).getTime();

test('weeks start on Sunday', () => {
  const s = weekStart(WED);
  assert.equal(s.getDay(), 0);
  assert.equal(s.getDate(), 20);
  assert.equal(weekStart(WED, -1).getDate(), 13);
});

test('a week: minutes per day, active days, passed skills, top mistake', () => {
  const p = store.create('זוהר', 'a');
  p.settings.sessionMin = 10;
  p.days = { '2026-12-20': 600, '2026-12-22': 120, '2026-12-23': 30, '2026-12-19': 900 };
  p.rounds = [
    { ts: at(20), score: 80, weak: ['rush'], kind: 'lesson' },
    { ts: at(22), score: 60, weak: ['rush', 'leftWeak'], kind: 'lesson' },
    { ts: at(23), score: 70, weak: ['leftWeak', 'rush'], kind: 'beat' },
    { ts: at(19), score: 10, weak: ['miss', 'miss'], kind: 'lesson' }, // Saturday before: not this week
  ];
  store.skillState(p, 'r4').tests = [{ ts: at(22), pass: true }];
  store.skillState(p, 'l4').tests = [{ ts: at(23), pass: false }];
  p.free = [{ ts: at(23), dur: 300 }];
  const w = weeklySummary(p, weekStart(WED));
  assert.equal(w.days.length, 7);
  assert.deepEqual(w.days.map(d => d.sec), [600, 0, 120, 30, 0, 0, 0]);
  assert.equal(w.totalSec, 750);
  assert.equal(w.activeDays, 2);   // a day counts with at least one minute
  assert.equal(w.goalDays, 1);
  assert.equal(w.rounds, 3);
  assert.equal(w.avg, 70);
  assert.deepEqual(w.passed.map(s => s.id), ['r4']);
  assert.equal(w.failedTests, 1);
  assert.equal(w.topMistake.key, 'rush');
  assert.equal(w.topMistake.rounds, 3);
  assert.deepEqual(w.played, { coach: 2, beats: 1 });
  assert.equal(w.freeSessions, 1);
});

test('an empty week has no mistake and no average', () => {
  const w = weeklySummary(store.create('עידן', 'b'), weekStart(WED));
  assert.equal(w.totalSec, 0);
  assert.equal(w.avg, null);
  assert.equal(w.topMistake, null);
});
