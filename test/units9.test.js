// Units 9 to 12 (triplets, flams, ghost notes, the down-up stroke) and the grooves and fills game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, SKILL_BY_ID, UNITS, BELTS, parsePattern } from '../js/curriculum.js';
import { buildRound, Grader } from '../js/grader.js';
import { notationSVG, skillBar } from '../js/notation.js';
import { ADVANCED, ADVANCED_GAME } from '../js/lineardata.js';

test('units 9 to 12 earn black-belt ranks 4 to 7', () => {
  const u = UNITS.slice(8);
  assert.deepEqual(u.map(x => x.id), ['u9', 'u10', 'u11', 'u12']);
  assert.deepEqual(u.map(x => BELTS[x.belt].id), ['dan4', 'dan5', 'dan6', 'dan7']);
  u.forEach(x => assert.ok(SKILLS.filter(s => s.unit === x.id).length >= 3, x.id));
});

test('every pattern fills whole bars and every skill has a start below its target', () => {
  SKILLS.forEach(s => {
    const n = parsePattern(s.pattern).length;
    assert.equal((s.sub * 4 * 4) % n, 0, s.id);
    assert.ok(s.start < s.target, s.id);
    assert.ok(s.teach.length && s.look, s.id);
  });
});

test('triplets: three strokes in each tick, the leading hand flips every beat', () => {
  const r = buildRound(SKILL_BY_ID.trip, 60, 4, 10);
  assert.equal(r.notes.length, 12);
  assert.deepEqual(r.notes.slice(0, 6).map(n => n.hand).join(''), 'RLRLRL');
  assert.ok(Math.abs(r.notes[3].t - 11) < 1e-9);      // the 4th stroke is on beat 2
  const svg = notationSVG(skillBar(SKILL_BY_ID.trip));
  assert.ok(svg.includes('>3<'), 'triplet mark');
});

test('flams: the round expects the grace note a little early, and a played flam scores', () => {
  const sk = SKILL_BY_ID.flam1, r = buildRound(sk, 60, 8, 10);
  assert.ok(Math.abs(r.notes[0].t - (10 - 0.025)) < 1e-9);
  const g = new Grader(r, { hitLevel: 0.5 });
  r.notes.forEach(n => g.onset({ time: n.t, peak: 0.6 }));
  assert.ok(g.finalize().score >= 90);
  assert.ok(notationSVG(skillBar(sk)).includes('gstk'));
});

test('ghost notes and down-up strokes are graded on the accents', () => {
  for (const id of ['ghost1', 'du2']) {
    const r = buildRound(SKILL_BY_ID[id], 60, 8, 10);
    const g = new Grader(r, { hitLevel: 0.2 });
    r.notes.forEach(n => g.onset({ time: n.t, peak: n.acc ? 0.9 : 0.25 }));
    const m = g.finalize();
    assert.ok(m.score >= 85, id + ' ' + m.score);
    assert.ok(!(m.weak || []).includes('accent'), id);
  }
});

test('grooves and fills: open hi-hat, Mediterranean rhythms, paradiddle fills never stack two drums', () => {
  assert.equal(ADVANCED.length, 13);
  const disco = ADVANCED[0], hat = disco.rows.find(r => r.cls === 'hat');
  assert.deepEqual(hat.open, [2, 6, 10, 14]);
  assert.ok(disco.slots[2].drums.includes('ohat'));
  const svg = notationSVG(ADVANCED_GAME.notation(disco));
  assert.equal((svg.match(/class="hd open"/g) || []).length, 4);
  const para = ADVANCED.find(x => x.short === 'פרדידל עם בס');
  assert.equal(para.slots.map(s => s.hand).join(''), 'RLRKLRLKRLRKLRLK');
  assert.ok(para.slots.every(s => s.drums.length === 1));
  ADVANCED.forEach(x => {
    assert.ok(ADVANCED_GAME.cyc(x).length >= 8, x.id);
    x.rows.forEach(r => assert.ok(r.on.every(k => k >= 0 && k < 16)));
  });
});
