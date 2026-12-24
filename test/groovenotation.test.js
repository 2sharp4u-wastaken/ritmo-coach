// Notation for the 8th-note groove games (rock beats, hand and foot, fills, feet): one note per step that plays,
// all the drums of a step on one stem, rests where nothing plays, and the sticking each game promises.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notationSVG, rowsNotation } from '../js/notation.js';

// the game files reach the screen module, which looks for the page on load: give it an empty one
const el = () => ({ style: {}, dataset: {}, getContext: () => ({}), classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
globalThis.document ??= { getElementById: () => el(), createElement: el, querySelector: () => el(), querySelectorAll: () => [], addEventListener() {}, body: el(), documentElement: el() };
globalThis.window ??= globalThis;
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { ROCK, BEATS } = await import('../js/beats.js');
const { LIMB_GAME, LIMBS } = await import('../js/limbs.js');
const { FILL_GAME, FILLS } = await import('../js/fills.js');
const { FOOT_GAME, FEET } = await import('../js/feet.js');

const count = (s, re) => (s.match(re) || []).length;
const games = [[ROCK, BEATS], [LIMB_GAME, LIMBS], [FILL_GAME, FILLS], [FOOT_GAME, FEET]];

test('every groove game has notation, one slot per 8th, drums match the grid', () => {
  for (const [G, items] of games) {
    assert.equal(typeof G.notation, 'function', G.key);
    for (const it of items) {
      const bar = G.notation(it);
      assert.equal(bar.sub, 2, it.id);
      assert.equal(bar.slots.length, 8, it.id);
      const onRows = it.rows.reduce((a, r) => a + r.on.length, 0);
      assert.equal(bar.slots.filter(Boolean).reduce((a, s) => a + s.drums.length, 0), onRows, it.id);
      const svg = notationSVG(bar);
      assert.equal(count(svg, /class="nt[ "]/g), 8, it.id);
    }
  }
});

test('rock beat 1: cymbal on every 8th, no sticking line, snare and bass on their counts', () => {
  const bar = ROCK.notation(BEATS[0]);
  assert.ok(bar.slots.every(s => s.drums.includes('hat')));
  assert.deepEqual(bar.slots.map((s, k) => s.drums.includes('snare') ? k : -1).filter(k => k >= 0), [2, 6]);
  const svg = notationSVG(bar);
  assert.equal(count(svg, /class="stk /g), 0);
  assert.equal(count(svg, /class="cnt/g), 8);
});

test('hand and foot: R where the hand plays, K where only the foot does', () => {
  const svg = notationSVG(LIMB_GAME.notation(LIMBS[1])); // foot 1 and 3, hand 2 and 4
  assert.deepEqual([...svg.matchAll(/class="stk (R|L|K)"/g)].map(m => m[1]).join(''), 'KRKR');
});

test('fills: hands alternate with the count, a bass-only slot is K', () => {
  const svg = notationSVG(FILL_GAME.notation(FILLS[0]));
  assert.deepEqual([...svg.matchAll(/class="stk (R|L|K)"/g)].map(m => m[1]).join(''), 'RLRLRLRL');
  const bar = rowsNotation({ rows: [{ cls: 'kick', on: [0] }, { cls: 'snare', on: [1] }] }, { hand: (k, d) => (d.some(x => x !== 'kick') ? 'R' : 'K') });
  assert.equal(bar.slots[0].hand, 'K'); assert.equal(bar.slots[2], null);
});

test('feet: the hi-hat pedal is drawn under the staff', () => {
  const it = FEET.find(f => f.rows.some(r => r.cls === 'pedal'));
  const svg = notationSVG(FOOT_GAME.notation(it));
  assert.match(svg, /class="hd x" d="M[\d.]+ 52 /); // pedal x centred at y = 56
});
