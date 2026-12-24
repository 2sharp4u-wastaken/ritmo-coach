// Reading games: random bars are always four beats, use only their belt's note values, and repeat with a seed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { READ_BELTS, genBar, genBars, rng, beltPassed, beltOpen } from '../js/readgen.js';
import { parseBar, parseScore, scoreRound } from '../js/score.js';
import { Grader } from '../js/grader.js';

test('500 bars per belt: valid, start with a note, only the belt\'s values', () => {
  const allowed = { r1: /^r?[qhw]$/, r2: /^r?[qhe]$/, r3: /^r?[qes]$/, r4: /^r?[qhes]\.?$/, r5: /^r?[qhest]$/ };
  READ_BELTS.forEach(b => {
    const r = rng(7);
    for (let i = 0; i < 500; i++) {
      const bar = genBar(b, r), notes = parseBar(bar);
      assert.ok(!notes[0].rest, `${b.id}: "${bar}" starts with a rest`);
      bar.split(' ').forEach(t => assert.match(t, allowed[b.id], `${b.id}: ${t} in "${bar}"`));
    }
  });
});

test('the same seed gives the same bars; later belts use their new values', () => {
  assert.deepEqual(genBars(READ_BELTS[2], 4, rng(42)), genBars(READ_BELTS[2], 4, rng(42)));
  const many = genBars(READ_BELTS[4], 200, rng(3)).join(' ');
  assert.ok(/t t t/.test(many));
  assert.ok(/s/.test(genBars(READ_BELTS[2], 200, rng(3)).join(' ')));
});

test('belt test: 80 and no bar mostly missed', () => {
  const bars = parseScore(['q q q q', 'e e e e q q', 'h h', 'q q h']);
  const round = scoreRound(bars, 60, 10), g = new Grader(round, { hitLevel: 0.5 });
  round.notes.forEach(n => g.onset({ time: n.t, peak: 0.5 }));
  const m = g.finalize();
  assert.ok(beltPassed(m, round));
  const r2 = scoreRound(bars, 60, 10), g2 = new Grader(r2, { hitLevel: 0.5 });
  r2.notes.forEach((n, i) => { if (i < 4 || i >= 10) g2.onset({ time: n.t, peak: 0.5 }); });   // the second bar skipped
  assert.ok(!beltPassed({ ...g2.finalize(), score: 85 }, r2));
  assert.ok(beltOpen(0, () => 0) && !beltOpen(1, () => 0) && beltOpen(1, id => id === 'r1'));
});
