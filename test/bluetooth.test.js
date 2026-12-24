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
