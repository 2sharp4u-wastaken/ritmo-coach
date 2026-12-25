// Notation tests: one bar per skill, counting words, beams, accents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, SKILL_BY_ID, parsePattern } from '../js/curriculum.js';
import { notationSVG, skillBar, countOf } from '../js/notation.js';

const count = (s, re) => (s.match(re) || []).length;

test('every skill fills one 4/4 bar with whole pattern cycles', () => {
  for (const s of SKILLS) {
    const bar = skillBar(s), cyc = parsePattern(s.pattern).length;
    assert.equal(bar.slots.length, 4 * s.sub, s.id);
    assert.equal(bar.slots.length % cyc, 0, `${s.id}: bar is not whole cycles`);
  }
});

test('counting: quarters, 8ths and 16ths', () => {
  assert.deepEqual([0, 1, 2, 3].map(k => countOf(k, 1)), ['1', '2', '3', '4']);
  assert.deepEqual([0, 1, 2, 3].map(k => countOf(k, 2)), ['1', '+', '2', '+']);
  assert.deepEqual([0, 1, 2, 3, 4].map(k => countOf(k, 4)), ['1', 'e', '+', 'a', '2']);
});

test('paradiddle bar: 8 notes, sticking in order, 4 beams', () => {
  const svg = notationSVG(skillBar(SKILL_BY_ID.para));
  assert.equal(count(svg, /class="nt /g), 8);
  assert.deepEqual([...svg.matchAll(/class="stk (R|L)"/g)].map(m => m[1]).join(''), 'RLRRLRLL');
  assert.equal(count(svg, /<rect class="ink" x="[\d.]+" y="-?[\d.]+" width="[\d.]+" height="3.6"/g), 4);
});

test('16th notes get two beams per beat, accents get a mark', () => {
  const svg = notationSVG(skillBar(SKILL_BY_ID.boss));
  assert.equal(count(svg, /height="3.6"/g), 8);
  assert.equal(count(svg, /class="accm"/g), 4);
});

test('quarter notes have no beams', () => {
  assert.equal(count(notationSVG(skillBar(SKILL_BY_ID.r4)), /height="3.6"/g), 0);
});

test('a song bar becomes notation in the plainest note values that hold it', async () => {
  const { songBarNotation, notationSVG } = await import('../js/notation.js');
  const q = songBarNotation({ hat: [0, 4, 8, 12], snare: [4, 12], kick: [0, 8] });
  assert.equal(q.sub, 1); assert.deepEqual(q.slots[1].drums, ['hat', 'snare']);
  const e = songBarNotation({ crash: [0], hat: [2, 4, 6, 8, 10, 12, 14], snare: [4, 12], kick: [0, 8] });
  assert.equal(e.sub, 2); assert.deepEqual(e.slots[0].drums, ['crash', 'kick']);
  assert.equal(songBarNotation({ snare: [12, 13, 14, 15] }).sub, 4);
  const rest = songBarNotation({}); assert.ok(rest.slots.every(x => x === null));
  assert.ok(!/<circle/.test(notationSVG(q, { repeat: false })));
});
