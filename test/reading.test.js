// Reading course tests: bar parsing, counting, sticking, drawing and the graded round.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBar, parseScore, countAt, scoreSVG, scoreRound, xAt, TPB } from '../js/score.js';
import { CHAPTERS, LESSONS, lessonOpen } from '../js/readcourse.js';
import { Grader } from '../js/grader.js';

const count = (s, re) => (s.match(re) || []).length;

test('every lesson: bars of exactly four beats, unique ids', () => {
  const ids = new Set();
  LESSONS.forEach(l => { assert.ok(!ids.has(l.id)); ids.add(l.id); assert.ok(l.bars.length >= 4, l.id); parseScore(l.bars); });
  assert.ok(CHAPTERS.length >= 5 && CHAPTERS.every(c => c.intro.length > 40));
});

test('parseBar: values, dots, rests, wrong lengths', () => {
  assert.deepEqual(parseBar('q. e h').map(n => [n.start, n.dur]), [[0, 18], [18, 6], [24, 24]]);
  assert.ok(parseBar('rq q h')[0].rest);
  assert.throws(() => parseBar('q q q'), /3 beats/);
  assert.throws(() => parseBar('e t t t e h'), /triplet/);
});

test('counting words and sticking', () => {
  assert.deepEqual([0, 3, 6, 9, 12, 4, 8].map(countAt), ['1', 'e', '+', 'a', '2', 'ו', 'ה']);
  assert.equal(parseScore(['e e e e e e e e'])[0].map(n => n.hand).join(''), 'RLRLRLRL');
  assert.equal(parseScore(['e s s e s s h'])[0].map(n => n.hand).join(''), 'RRLRRLR');   // 1 + a: the + is the right hand
  assert.equal(parseScore(['t t t t t t h'])[0].map(n => n.hand).join(''), 'RLRRLRR');
  assert.equal(parseScore(['q q q q'])[0].map(n => n.hand).join(''), 'RRRR');
});

test('drawing: open heads for half and whole notes, beams, triplet mark, every note marked', () => {
  const bars = parseScore(['h h', 'w', 's s s s q e e q', 't t t q h']);
  const { svg, marks } = scoreSVG(bars);
  assert.equal(count(svg, /class="hd open"/g), 4);
  assert.equal(marks.length, 2 + 1 + 8 + 5);
  assert.equal(count(svg, /height="3.6"/g), 2 + 1 + 1);          // two beams on the 16ths, one on the 8ths, one on the triplet
  assert.equal(count(svg, /class="tup"/g), 1);
  assert.ok(xAt(4, 4) > xAt(3.75, 4) && xAt(0, 4) < xAt(1, 4));
});

test('scoreRound: rests are skipped, times follow the note values', () => {
  const r = scoreRound(parseScore(['q rq h', 'e e q h']), 60, 10);
  assert.deepEqual(r.notes.map(n => n.t - 10), [0, 2, 4, 4.5, 5, 6]);
  assert.deepEqual(r.notes.map(n => n.mi), [0, 2, 3, 4, 5, 6]);
  assert.equal(r.end, 18);
  const g = new Grader(r, { hitLevel: 0.5 });
  r.notes.forEach(n => g.onset({ time: n.t, peak: 0.5 }));
  assert.ok(g.finalize().score >= 90);
});

test('lessons open in order, two stars each', () => {
  const s = { c1l1: 2 };
  assert.ok(lessonOpen('c1l1', () => 0));
  assert.ok(!lessonOpen('c1l2', () => 0));
  assert.ok(lessonOpen('c1l2', id => s[id] || 0));
  assert.ok(!lessonOpen('c1l3', id => s[id] || 0));
});
