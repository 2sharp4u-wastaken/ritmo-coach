// Written songs: validation catches what the editor must not save, and a valid one plays like the built-in songs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSong, songBars, SONGS, chartPos, groupSongs, songFamily, onsetEnvelope, findSync, GROOVES } from '../js/songs.js';

const ok = () => ({ id: 'my1', title: 'השיר שלנו', bpm: 96, style: 'rock', sections: [{ name: 'בית', bars: 4, chords: ['C', 'G', 'Am', 'F'], groove: 'beat8', fill: 'end2', crash: true }] });

test('a complete song is valid and expands to bars', () => {
  assert.deepEqual(validateSong(ok()), []);
  assert.equal(songBars(ok()).length, 4);
  SONGS.forEach(s => assert.deepEqual(validateSong(s), [], s.id));
});

test('missing title, bad tempo, no sections, unknown chord or groove are reported', () => {
  const a = ok(); a.title = ' '; assert.ok(validateSong(a).some(e => /שם/.test(e)));
  const b = ok(); b.bpm = 10; assert.ok(validateSong(b).some(e => /מהירות/.test(e)));
  const c = ok(); c.sections = []; assert.ok(validateSong(c).some(e => /חלק/.test(e)));
  const d = ok(); d.sections[0].chords = ['C', 'Hm']; assert.ok(validateSong(d).some(e => /Hm/.test(e)));
  const e = ok(); e.sections[0].groove = 'polka'; assert.ok(validateSong(e).some(x => /מקצב/.test(x)));
  assert.ok(validateSong(null).length);
});

test('a chart follows its own recording: bar and place in the bar from the time since the first beat', () => {
  assert.deepEqual(chartPos(-1, 120, 8), { bar: 0, frac: 0, before: true, done: false });
  const p = chartPos(3, 120, 8); // a bar at 120 lasts 2 s, so 3 s is halfway through bar 2
  assert.equal(p.bar, 1); assert.ok(Math.abs(p.frac - 0.5) < 1e-9);
  assert.equal(chartPos(17, 120, 8).done, true); assert.equal(chartPos(17, 120, 8).bar, 7);
  assert.equal(chartPos(5, 80, 0).bar, 0);
});

test('levels of one written song group under one entry, in level order; other songs stay alone', () => {
  const mk = (id, title, extra = {}) => ({ ...ok(), id, title, ...extra });
  const list = [mk('mysandman2', 'Enter Sandman - שלב 2'), mk('mymasq1', 'Final Masquerade - שלב 1'), mk('mysandman1', 'Enter Sandman - שלב 1'),
    mk('mymasq2', 'Final Masquerade - שלב 2'), mk('my9', 'השיר של זוהר'), mk('myA', 'Song A', { group: 'Duo' }), mk('myB', 'Song B', { group: 'Duo', step: 2 })];
  const g = groupSongs(list);
  assert.deepEqual(g.map(x => x.name), ['Enter Sandman', 'Final Masquerade', 'השיר של זוהר', 'Duo']);
  assert.deepEqual(g[0].songs.map(s => s.id), ['mysandman1', 'mysandman2']);
  assert.deepEqual(g[0].steps, [1, 2]);
  assert.equal(g[2].songs.length, 1);
  assert.deepEqual(g[3].songs.map(s => s.id), ['myA', 'myB']);
  assert.equal(songFamily(mk('x', 'Rock - Level 3')).step, 3);
  assert.equal(groupSongs(SONGS).length, SONGS.length);
});

// a made-up recording: a soft pad, then drums (strong on the beat, soft on the 8ths) from `start` at `bpm`
function fakeSong(bpm, start, dur = 60, rate = 22050) {
  const s = new Float32Array(rate * dur); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
  for (let i = 0; i < s.length; i++) s[i] = 0.02 * Math.sin(i * 2 * Math.PI * 110 / rate) + 0.003 * rnd();
  const beat = 60 / bpm, hit = (t, amp) => { const a = Math.round(t * rate); for (let j = 0; j < 2000 && a + j < s.length; j++) s[a + j] += amp * rnd() * Math.exp(-j / 400); };
  for (let k = 0; start + k * beat / 2 < dur; k++) hit(start + k * beat / 2, k % 2 ? 0.2 : 0.6);
  return { s, rate };
}
test('auto sync finds the recording\'s tempo and the time of its first bar', () => {
  for (const [bpm, start, chartBpm] of [[80.4, 2.3, 80], [82, 1.08, 80], [123.6, 0.71, 123], [79.2, 5.05, 80], [80, 0, 80]]) {
    const { s, rate } = fakeSong(bpm, start), r = findSync(onsetEnvelope(s, rate), chartBpm);
    assert.ok(Math.abs(r.bpm - bpm) < 0.05, `bpm ${r.bpm} vs ${bpm}`);
    assert.ok(Math.abs(r.offset - start) < 0.03, `offset ${r.offset} vs ${start}`);
  }
});
test('a silent groove keeps bars without drums in a chart', () => {
  const s = { ...ok(), sections: [{ name: 'שקט', bars: 3, chords: ['C'], groove: 'rest' }] };
  assert.deepEqual(validateSong(s), []);
  const b = songBars(s); assert.equal(b.length, 3); assert.equal(Object.keys(b[0].rows).length, 0);
  assert.ok(GROOVES.rest);
});

test('a hand-written drum part plays in its section and must use known drums and steps', async () => {
  const { validPart } = await import('../js/songs.js');
  const s = { ...ok(), sections: [{ name: 'בית', bars: 2, chords: ['Am'], groove: 'custom', part: { hat: [0, 4, 8, 12], kick: [0, 6, 8], snare: [4, 12] } }] };
  assert.deepEqual(validateSong(s), []);
  assert.deepEqual(songBars(s)[1].rows.kick, [0, 6, 8]);
  assert.equal(validPart({ cowbell: [0] }), false); assert.equal(validPart({ hat: [16] }), false); assert.equal(validPart(null), false);
  const bad = { ...ok(), sections: [{ ...s.sections[0], part: { hat: [-1] } }] };
  assert.ok(validateSong(bad).length);
});
test('tapped part starts become whole-bar sections, none over 32 bars', async () => {
  const { marksToSections } = await import('../js/songs.js');
  assert.deepEqual(marksToSections([8, 4, 4, 0, 99], 20).map(x => [x.from, x.bars, x.part]), [[0, 4, 0], [4, 4, 1], [8, 12, 2]]);
  assert.deepEqual(marksToSections([], 70).map(x => x.bars), [32, 32, 6]);
});
test('the tempo of a recording is found from the recording alone', async () => {
  const { estimateTempo } = await import('../js/songs.js');
  for (const [bpm, start] of [[82, 1.08], [123.6, 0.71], [96, 0.5]]) {
    const { s, rate } = fakeSong(bpm, start), env = onsetEnvelope(s, rate);
    const r = findSync(env, estimateTempo(env));
    assert.ok(Math.abs(r.bpm - bpm) < 0.3, `${r.bpm} vs ${bpm}`); assert.ok(Math.abs(r.offset - start) < 0.04, `${r.offset} vs ${start}`);
  }
});
