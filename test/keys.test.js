// The computer keyboard as a stand-in kit: each key sends the note of the pad it stands for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY_NOTE, drumOf, padOf } from '../js/audio.js';

test('keys map to the kit\'s drums', () => {
  const d = c => drumOf(KEY_NOTE[c]);
  assert.equal(d('Space'), 'kick'); assert.equal(d('KeyF'), 'snare'); assert.equal(d('KeyH'), 'hat');
  assert.equal(d('KeyC'), 'crash'); assert.equal(d('KeyR'), 'ride'); assert.equal(d('KeyV'), 'pedal');
  assert.deepEqual(['KeyT', 'KeyY', 'KeyU'].map(c => padOf(KEY_NOTE[c])), ['tom1', 'tom2', 'tom3']);
});
