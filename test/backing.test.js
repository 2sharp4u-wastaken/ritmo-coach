// Backing music: chord parsing, every style's bar, swing, the drummer's part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseChord, STYLES, STYLE_BY_ID, barEvents, grooveRows } from '../js/backing.js';

test('chords: major, minor, sevenths, sharps and flats', () => {
  const c = parseChord('C'); assert.deepEqual(c.notes, [60, 64, 67]);
  const am = parseChord('Am'); assert.ok(am.minor); assert.deepEqual(am.notes.map(n => n - am.root), [0, 3, 7]);
  assert.deepEqual(parseChord('G7').tones, [0, 4, 7, 10]);
  assert.deepEqual(parseChord('Cmaj7').tones, [0, 4, 7, 11]);
  assert.equal(parseChord('F#m').root % 12, 6);
  assert.equal(parseChord('Bb').root % 12, 10);
  assert.throws(() => parseChord('H'));
  STYLES.forEach(s => s.prog.forEach(ch => { const r = parseChord(ch).root; assert.ok(r >= 55 && r <= 66, ch); }));
});

test('every style: steps inside the bar, bass in a low register, something on beat 1', () => {
  for (const s of STYLES) {
    const ev = barEvents(s, s.prog[0]);
    assert.ok(ev.every(e => e.step >= 0 && e.step < 16), s.id);
    assert.ok(ev.filter(e => e.voice === 'bass').every(e => e.midi < 55), s.id + ' bass too high');
    assert.ok(ev.some(e => e.step === 0), s.id);
    assert.ok(s.bpm[1] <= s.bpm[0] && s.bpm[0] <= s.bpm[2], s.id);
    assert.ok(grooveRows(s).length >= 2, s.id);
  }
});

test('swing delays only the off-beat 8ths; drums can be left out for the drummer', () => {
  const sh = STYLE_BY_ID.shuffle, ev = barEvents(sh, 'A7');
  const ride = ev.filter(e => e.drum === 'ride');
  assert.deepEqual(ride.map(e => e.at), [0, 2.67, 4, 6.67, 8, 10.67, 12, 14.67]);
  assert.equal(barEvents(sh, 'A7', { drums: false }).filter(e => e.what === 'drum').length, 0);
  assert.ok(barEvents(STYLE_BY_ID.rock, 'C').every(e => Number.isInteger(e.at)));
});
