// Grader tests: build a round, feed it synthetic strokes, check the score and the named weaknesses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePattern, SKILL_BY_ID } from '../js/curriculum.js';
import { buildRound, Grader, testPassed } from '../js/grader.js';

const rl = SKILL_BY_ID.rl, para = SKILL_BY_ID.para;
// strokes at every note time, with optional timing offset, loudness and skipping
function play(round, { off = () => 0, peak = () => 0.5, skip = () => false } = {}) {
  const g = new Grader(round, { hitLevel: 0.5 });
  round.notes.forEach((n, i) => { if (!skip(i)) g.onset({ time: n.t + off(i), peak: peak(n, i) }); });
  return g.finalize();
}

test('parsePattern reads hands and accents', () => {
  assert.deepEqual(parsePattern('>RLRR'), [{ hand: 'R', acc: true }, { hand: 'L', acc: false }, { hand: 'R', acc: false }, { hand: 'R', acc: false }]);
});

test('buildRound: count-in clicks, note grid and end time', () => {
  const r = buildRound(rl, 60, 16, 10);
  assert.equal(r.notes.length, 32);
  assert.equal(r.clicks.filter(c => c.countIn).length, 4);
  assert.equal(r.iv, 0.5);
  assert.equal(r.end, 26);
  assert.deepEqual(r.notes.slice(0, 4).map(n => n.hand), ['R', 'L', 'R', 'L']);
});

test('perfect even strokes score high and pass a test', () => {
  const m = play(buildRound(rl, 80, 16, 5));
  assert.ok(m.score >= 95, `score ${m.score}`);
  assert.equal(m.cnt.perfect, 32);
  assert.equal(m.stars, 3);
  assert.ok(testPassed(m));
});

test('skipping strokes is named as a miss and fails the test', () => {
  const m = play(buildRound(rl, 80, 16, 5), { skip: i => i % 3 === 0 });
  assert.ok(m.weak.includes('miss'));
  assert.ok(!testPassed(m));
});

test('playing early is named as rushing', () => {
  const m = play(buildRound(rl, 70, 16, 5), { off: () => -0.04 });
  assert.ok(m.weak.includes('rush'), m.weak.join());
});

test('playing late is named as dragging', () => {
  const m = play(buildRound(rl, 70, 16, 5), { off: () => 0.04 });
  assert.ok(m.weak.includes('drag'), m.weak.join());
});

test('stray strokes between notes count as extra', () => {
  const r = buildRound(SKILL_BY_ID.r4, 60, 16, 5), g = new Grader(r, { hitLevel: 0.5 });
  r.notes.forEach(n => { g.onset({ time: n.t, peak: 0.5 }); g.onset({ time: n.t + 0.5, peak: 0.5 }); });
  const m = g.finalize();
  assert.equal(m.cnt.extra, 16);
  assert.ok(m.weak.includes('extra'));
});

test('a weak second stroke in doubles is named', () => {
  const m = play(buildRound(para, 60, 16, 5), { peak: (n) => (n.pos === 3 || n.pos === 7) ? 0.2 : 0.5 });
  assert.ok(m.weak.includes('double'), m.weak.join());
});

test('a weak left hand is named', () => {
  const m = play(buildRound(rl, 70, 16, 5), { peak: n => n.hand === 'L' ? 0.25 : 0.5 });
  assert.ok(m.weak.includes('leftWeak'), m.weak.join());
});

test('a kit stroke with the wrong hand is not matched to the other hand', () => {
  const r = buildRound(rl, 60, 16, 5), g = new Grader(r, { hitLevel: 0.5 });
  const res = g.onset({ time: r.notes[1].t, peak: 0.5, hand: 'R', midi: true });
  assert.ok(res.extra && res.wrongHand);
});
