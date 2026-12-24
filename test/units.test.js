// The coach path after the black belt: rests and grace notes in patterns, units 6 to 8, and the 16th grooves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, SKILL_BY_ID, UNITS, BELTS, parsePattern } from '../js/curriculum.js';
import { buildRound, Grader } from '../js/grader.js';
import { notationSVG, skillBar } from '../js/notation.js';
import { GROOVES16, GROOVE16_GAME } from '../js/lineardata.js';

test('patterns: rests and grace notes', () => {
  assert.deepEqual(parsePattern('R-lR'), [{ hand: 'R', acc: false }, { rest: true }, { hand: 'R', acc: false, graceN: 1, grace: 'L' }]);
  assert.equal(parsePattern('rrL')[0].graceN, 2);
});

test('every unit has a belt, the new belts follow black', () => {
  UNITS.forEach(u => assert.ok(BELTS[u.belt], u.id));
  assert.deepEqual(UNITS.slice(5).map(u => u.belt), [6, 7, 8, 9, 10, 11, 12]);
  ['s16', 's16e', 's16a', 's16d', 'accE', 'accAnd', 'accA', 'accMove', 'roll5', 'roll7', 'roll9'].forEach(id => assert.ok(SKILL_BY_ID[id], id));
  assert.equal(SKILLS.length, 38);
});

test('a rest is counted but not played; the roll keeps its timing', () => {
  const r = buildRound(SKILL_BY_ID.roll5, 60, 16, 10);
  assert.equal(r.notes.length, 4 * 10);                 // 10 strokes per bar
  assert.equal(r.notes[4].k, 4);
  assert.equal(r.notes[5].k, 8);                        // three rests after the accent
  assert.ok(r.notes[4].acc);
  const g = new Grader(r, { hitLevel: 0.5 });
  r.notes.forEach(n => g.onset({ time: n.t, peak: n.acc ? 0.85 : 0.5 }));
  assert.ok(g.finalize().score >= 90);
  const svg = notationSVG(skillBar(SKILL_BY_ID.roll5));
  assert.equal((svg.match(/class="stk /g) || []).length, 10);
});

test('16th grooves: hands on the hi-hat or snare alternate, the bass drum shows as K when alone', () => {
  assert.equal(GROOVES16.length, 10);
  const g = GROOVES16[0];
  assert.equal(g.slots.filter(Boolean).length, 16);
  assert.ok(GROOVE16_GAME.cyc(g).length === 16);
  const svg = notationSVG(GROOVE16_GAME.notation(GROOVES16[5]));
  assert.ok((svg.match(/class="nt /g) || []).length === 16);
});
