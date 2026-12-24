// Songs: every chart is complete, melodies fill their bars, the graded round follows the drum part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, GROOVES, FILLS, songBars, songRound, parseMelodyBar, rowList } from '../js/songs.js';
import { STYLE_BY_ID, parseChord } from '../js/backing.js';
import { Grader } from '../js/grader.js';

test('every song: known style, grooves and fills exist, chords parse, melodies fill each bar', () => {
  const ids = new Set();
  for (const s of SONGS) {
    assert.ok(!ids.has(s.id)); ids.add(s.id);
    assert.ok(STYLE_BY_ID[s.style], s.id);
    assert.ok(/נחלת הכלל|שיר מקורי/.test(s.credit), s.id + ': credit must say public domain or original');
    s.sections.forEach(sec => {
      assert.ok(GROOVES[sec.groove], `${s.id}/${sec.name} groove`);
      if (sec.fill) assert.ok(FILLS[sec.fill], `${s.id}/${sec.name} fill`);
      sec.chords.forEach(parseChord);
      if (sec.melody) assert.equal(sec.melody.length, sec.bars, `${s.id}/${sec.name} melody bars`);
    });
    const bars = songBars(s);
    assert.equal(bars.length, s.sections.reduce((a, x) => a + x.bars, 0));
    assert.ok(bars.every(b => Object.values(b.rows).flat().every(k => k >= 0 && k < 16)));
  }
  assert.ok(SONGS.length >= 8);
});

test('melody bars: notes, rests and lengths', () => {
  assert.deepEqual(parseMelodyBar('C4:4 r:4 G4:8'), [[0, 60, 4], [8, 67, 8]]);
  assert.deepEqual(parseMelodyBar('F#4:16'), [[0, 66, 16]]);
  assert.throws(() => parseMelodyBar('C4:4'), /lasts 4/);
});

test('a section opens on a crash and its last bar is the fill', () => {
  const bars = songBars(SONGS.find(s => s.id === 'ode'));
  const verse = bars.findIndex(b => b.name === 'בית');
  assert.ok(bars[verse].rows.crash.includes(0) && !bars[verse].rows.hat.includes(0));
  assert.ok(bars[verse + 7].fill && !bars[verse + 6].fill);
  assert.deepEqual(rowList(bars[verse].rows).map(r => r.cls), ['crash', 'hat', 'snare', 'kick']);
});

test('songRound: one stream for the mic, a part per drum, swing on the off-beats, perfect play scores high', () => {
  const bars = songBars(SONGS.find(s => s.id === 'saints'));
  const r = songRound(bars, 60, 10, { from: 2, to: 4, swing: 0.67 });
  assert.equal(r.end, 18);
  assert.equal(r.notes[0].bar, 2);
  const off = r.notes.find(n => n.col === 2);
  assert.ok(Math.abs(off.t - (10 + 2.67 * 0.25)) < 1e-9);
  assert.deepEqual(Object.keys(r.parts).sort(), ['crash', 'kick', 'ride', 'snare']);
  const g = new Grader(r, { hitLevel: 0.5 });
  r.notes.forEach(n => g.onset({ time: n.t, peak: 0.5 }));
  assert.ok(g.finalize().score >= 90);
});
