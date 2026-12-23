// Linear fills and 16th positions: well-formed slots, linear means one voice at a time, all 15 positions once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINEAR, POSITIONS, LINEAR_GAME, POSITION_GAME, parseLinear, COUNTS16 } from '../js/lineardata.js';
import { notationSVG } from '../js/notation.js';

test('linear fills: 16 slots, the bass drum in every fill, rows match the slots', () => {
  for (const f of LINEAR) {
    assert.equal(f.slots.length, 16, f.id);
    assert.ok(f.slots.some(s => s && s.hand === 'K'), f.id + ' has no bass drum');
    const onRows = f.rows.reduce((a, r) => a + r.on.length, 0), strokes = f.slots.filter(Boolean).length;
    assert.equal(onRows, strokes, f.id + ': two drums on one slot is not linear');
    assert.equal(LINEAR_GAME.cyc(f).length, strokes);
  }
  assert.throws(() => parseLinear('R L'), /2 slots/);
  assert.throws(() => parseLinear('R L K X R L K - R L K - R L K -'), /bad slot/);
});

test('16th positions: the 15 ways to fill a beat, each once, the same in every beat', () => {
  assert.equal(POSITIONS.length, 15);
  const keys = POSITIONS.map(x => x.slots.slice(0, 4).map(s => (s ? 1 : 0)).join(''));
  assert.equal(new Set(keys).size, 15);
  POSITIONS.forEach(x => { for (let b = 1; b < 4; b++) assert.deepEqual(x.slots.slice(b * 4, b * 4 + 4).map(Boolean), x.slots.slice(0, 4).map(Boolean)); });
  // hands follow the grid: right on 1 and +, left on e and a
  assert.equal(POSITIONS[14].slots.slice(0, 4).map(s => s.hand).join(''), 'RLRL');
  assert.equal(POSITION_GAME.cyc(POSITIONS[0]).length, 4);
});

test('counting and notation of a linear fill', () => {
  assert.deepEqual(COUNTS16.slice(0, 5), ['1', 'e', '+', 'a', '2']);
  const svg = notationSVG(LINEAR_GAME.notation(LINEAR[0]));
  assert.equal((svg.match(/class="stk K"/g) || []).length, 4);
  assert.equal((svg.match(/class="nt /g) || []).length, 16);
});
