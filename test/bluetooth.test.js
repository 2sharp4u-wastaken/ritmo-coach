// Bluetooth warning: a short line by default, a clear warning when the browser reports a big output delay.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const slot = { innerHTML: '' };
const el = () => ({ style: {}, dataset: {}, getContext: () => ({}), classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
globalThis.document ??= { getElementById: id => (id === 'btSlot' ? slot : el()), createElement: el, querySelector: () => el(), querySelectorAll: () => [], addEventListener() {}, body: el(), documentElement: el() };
globalThis.window ??= globalThis;
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { audio } = await import('../js/audio.js');
const { btSuspect, btSlotHTML, fillBtSlot, BT_SHORT } = await import('../js/calib.js');

test('short line by default, warning only when Bluetooth is likely', async () => {
  assert.ok(btSlotHTML().includes(BT_SHORT));
  audio.ctx = { outputLatency: 0.02 };
  assert.equal(await btSuspect(), false);
  assert.equal(await fillBtSlot(), false);
  assert.equal(slot.innerHTML, '');
  audio.ctx = { outputLatency: 0.22 };
  assert.equal(await btSuspect(), true);
  assert.equal(await fillBtSlot(), true);
  assert.match(slot.innerHTML, /בלוטות׳/);
  audio.ctx = null;
});

test('kit check: MIDI messages are described in plain words', async () => {
  const { describeMidi } = await import('../js/calib.js');
  assert.match(describeMidi([0x99, 38, 100]), /^מכה: תו 38, עוצמה 100, ערוץ 10$/);
  assert.match(describeMidi([0x89, 38, 0]), /שחרור/);
  assert.match(describeMidi([0xb9, 4, 90]), /פדל/);
});
