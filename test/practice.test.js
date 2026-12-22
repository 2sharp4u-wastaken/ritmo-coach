// Free practice helpers: tap tempo, tempo limits, timer text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tapTempo, clampBpm, fmtTime } from '../js/tempo.js';

test('tap tempo reads the gap between taps', () => {
  assert.equal(tapTempo([0, 0.75, 1.5, 2.25]), 80);
  assert.equal(tapTempo([0, 0.5]), null); // one gap is not enough
  assert.equal(tapTempo([0, 0.5, 5, 5.6, 6.2]), 100); // a long pause starts over
});
test('tempo stays between 40 and 200', () => {
  assert.equal(clampBpm(10), 40); assert.equal(clampBpm(260), 200); assert.equal(clampBpm(71.6), 72);
});
test('timer text', () => { assert.equal(fmtTime(0), '0:00'); assert.equal(fmtTime(65), '1:05'); assert.equal(fmtTime(-3), '0:00'); });
