// Gap metronome plan: click bars, silent bars, accent on 1, muted beats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clickPlan } from '../js/tempo.js';

const sounds = (cfg, beats) => Array.from({ length: beats }, (_, b) => clickPlan(b, cfg).sound ? 1 : 0).join('');

test('no gap: every beat clicks, beat 1 strong', () => {
  assert.equal(sounds({}, 8), '11111111');
  assert.ok(clickPlan(4, {}).strong && !clickPlan(5, {}).strong);
});

test('2 bars on, 2 bars off', () => {
  assert.equal(sounds({ on: 2, off: 2 }, 20), '11111111' + '00000000' + '1111');
  assert.ok(clickPlan(9, { on: 2, off: 2 }).silentBar);
});

test('accent off and muted beats', () => {
  assert.ok(!clickPlan(0, { accent: false }).strong);
  assert.equal(sounds({ mute: [false, true, false, true] }, 8), '10101010');
  assert.equal(sounds({ on: 1, off: 1, mute: [true] }, 8), '01110000');
});
