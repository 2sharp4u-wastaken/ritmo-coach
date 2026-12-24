// Onset detector: an acoustic kit rings, so with rise on, a cymbal that stays loud is one stroke, not many;
// pad and pillow (rise off) behave as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { PROFILES, MIC_SURFACES } from '../js/audio.js';

const DetectorCore = new Function(fs.readFileSync(new URL('../onset-worklet.js', import.meta.url), 'utf8') + '\n;return DetectorCore;')();
const SR = 48000;
// a stroke: sharp attack to `amp`, then a slow ring that decays by `decay` per second
function signal(strokes, secs, decay) {
  const x = new Float32Array(SR * secs);
  strokes.forEach(([t, amp]) => { const i0 = Math.round(t * SR); for (let i = i0; i < x.length; i++) { const e = amp * Math.exp(-(i - i0) / SR * decay); x[i] += e * Math.sin(i * 0.9); } });
  return x;
}
function onsets(cfg, x) {
  const out = [], d = new DetectorCore(SR, m => { if (m.type === 'onset') out.push(m.time); });
  d.config({ threshold: 0.05, refractory: 0.06, ...cfg });
  for (let i = 0; i < x.length; i += 128) d.process(x.subarray(i, i + 128), i / SR);
  return out;
}

test('a long cymbal ring is many strokes without rise, one with the acoustic kit profile', () => {
  const x = signal([[0.1, 0.8]], 1.2, 1.5); // rings above the threshold for most of a second
  assert.ok(onsets({ rise: 0 }, x).length > 3);
  assert.equal(onsets({ rise: PROFILES.drums.rise }, x).length, 1);
});

test('strokes over a ringing kit are still heard with rise on', () => {
  const strokes = [0.1, 0.35, 0.6, 0.85, 1.1].map(t => [t, 0.6]);
  assert.equal(onsets({ rise: PROFILES.drums.rise }, signal(strokes, 1.4, 3)).length, 5);
});

test('profiles: acoustic kit is a microphone surface with its own settings', () => {
  assert.deepEqual(MIC_SURFACES, ['pad', 'pillow', 'drums']);
  assert.ok(PROFILES.drums.rise > 1 && PROFILES.drums.thrFactor < 0.22);
  assert.equal(PROFILES.pad.rise, undefined);
});

test('16th notes at 120 over ringing drums: every stroke heard', () => {
  const strokes = Array.from({ length: 16 }, (_, k) => [0.1 + k * 0.125, 0.5]);
  assert.equal(onsets({ rise: PROFILES.drums.rise }, signal(strokes, 2.4, 4)).length, 16);
});
