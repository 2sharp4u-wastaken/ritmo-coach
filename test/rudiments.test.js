// Rudiment library tests: every rudiment fills a bar, notation draws grace notes and triplets, takes grade and earn tiers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUDIMENTS, RUD_BY_ID, CATS, parseCycle, rudBar, rudRound, cleanReps, tierEarned, blankState, filterRuds, isLearned, tierOpen, GRACE_LEAD } from '../js/rudlib.js';
import { notationSVG } from '../js/notation.js';
import { Grader, testPassed } from '../js/grader.js';

const count = (s, re) => (s.match(re) || []).length;

test('every rudiment: known category, valid slots, whole cycles in one bar, rising tiers', () => {
  const ids = new Set();
  for (const r of RUDIMENTS) {
    assert.ok(!ids.has(r.id), 'duplicate ' + r.id); ids.add(r.id);
    assert.ok(CATS.some(c => c.id === r.cat), r.id);
    const cyc = parseCycle(r.cycle);
    assert.equal((4 * r.sub) % cyc.length, 0, `${r.id}: ${cyc.length} slots don't fill a bar of ${4 * r.sub}`);
    assert.equal(rudBar(r).slots.length, 4 * r.sub);
    assert.ok(r.tiers[0] < r.tiers[1] && r.tiers[1] < r.tiers[2], r.id);
    assert.ok(r.how.length > 20, r.id);
  }
  assert.ok(RUDIMENTS.length >= 20);
});

test('slots: accents, flams, drags and rests', () => {
  assert.deepEqual(parseCycle('>R lR llL -'), [
    { hand: 'R', acc: true, grace: null, graceN: 0 }, { hand: 'R', acc: false, grace: 'L', graceN: 1 },
    { hand: 'L', acc: false, grace: 'L', graceN: 2 }, null]);
  assert.throws(() => parseCycle('X'));
});

test('notation: grace notes, triplet marks, rests', () => {
  const flam = notationSVG(rudBar(RUD_BY_ID.flam));
  assert.equal(count(flam, /class="hd gr"/g), 8);       // one grace note per flam, 8 flams
  assert.equal(count(flam, /class="gstk /g), 8);
  const drag = notationSVG(rudBar(RUD_BY_ID.drag));
  assert.equal(count(drag, /class="hd gr"/g), 16);      // two per drag
  const trip = notationSVG(rudBar(RUD_BY_ID.triple));
  assert.equal(count(trip, /class="tup"/g), 4);
  const five = notationSVG(rudBar(RUD_BY_ID.five));
  assert.equal(count(five, /class="stk /g), 10);        // 5 + 5 strokes, the rest are rests
  assert.equal(count(five, /class="nt /g), 16);
});

test('rudRound: notes skip rests, flams land a little early, counts per bar', () => {
  const r = rudRound(RUD_BY_ID.five, 60, 2, 10);
  assert.equal(r.notes.length, 20);
  assert.equal(r.end, 10 + 2 * 16 * 0.25);
  assert.equal(r.notes[4].k, 4); assert.ok(r.notes[4].acc);
  assert.equal(r.notes[5].k, 8);                       // after three rests
  const f = rudRound(RUD_BY_ID.flam, 60, 1, 10);
  assert.ok(Math.abs(f.notes[0].t - (10 - GRACE_LEAD[1])) < 1e-9);
});

function play(round, off = () => 0) {
  const g = new Grader(round, { hitLevel: 0.5 });
  round.notes.forEach((n, i) => g.onset({ time: n.t + off(i), peak: n.acc ? 0.8 : 0.5 }));
  return g.finalize();
}

test('a clean take passes, every bar counts as a clean rep', () => {
  const round = rudRound(RUD_BY_ID.single, 70, 4, 5);
  const m = play(round);
  assert.ok(m.score >= 90 && testPassed(m), `score ${m.score}`);
  assert.equal(cleanReps(round), 4);
});

test('a sloppy bar is not a clean rep', () => {
  const round = rudRound(RUD_BY_ID.single, 70, 4, 5);
  play(round, i => (i >= 16 && i < 32 ? 0.06 : 0));
  assert.equal(cleanReps(round), 3);
});

test('tiers: one at a time, only at the tier tempo, only on a pass', () => {
  const r = RUD_BY_ID.para, st = blankState();
  assert.equal(tierEarned(r, st, r.tiers[0] - 4, {}, true), 0);
  assert.equal(tierEarned(r, st, r.tiers[0], {}, false), 0);
  assert.equal(tierEarned(r, st, r.tiers[2] + 10, {}, true), 1);
  st.tier = 2;
  assert.equal(tierEarned(r, st, r.tiers[2], {}, true), 3);
  assert.ok(tierOpen(st, 2) && !tierOpen(blankState(), 1));
});

test('filters by category and learned', () => {
  const states = { single: { tier: 1 }, para: { learned: true, tier: 0 } };
  const of = id => states[id] || blankState();
  assert.ok(filterRuds(RUDIMENTS, { cat: 'flam' }).every(r => r.cat === 'flam'));
  assert.deepEqual(filterRuds(RUDIMENTS, { learned: 'yes' }, of).map(r => r.id).sort(), ['para', 'single']);
  assert.equal(filterRuds(RUDIMENTS, { learned: 'no' }, of).length, RUDIMENTS.length - 2);
  assert.ok(isLearned({ tier: 1 }) && !isLearned(blankState()));
});
