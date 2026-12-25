// Written songs: validation catches what the editor must not save, and a valid one plays like the built-in songs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSong, songBars, SONGS, chartPos, groupSongs, songFamily } from '../js/songs.js';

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
