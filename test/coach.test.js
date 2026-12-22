// Coach tests: tempo decisions and today's session plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { SKILL_BY_ID } from '../js/curriculum.js';
import { planSession, afterLessonRound, afterTest, speedUp, targetOf } from '../js/coach.js';

store.load();
const fresh = () => store.create('בדיקה', 'a');
const m = score => ({ score, cnt: { miss: 0 }, total: 32, weak: [] });

test('speedUp: big jump for a clean round, straight to target near the end', () => {
  assert.equal(speedUp(60, 80, 95), 10);
  assert.equal(speedUp(60, 80, 82), 8);
  assert.equal(speedUp(76, 80, 95), 4);
});

test('a new player gets greet, mic check, a new lesson with a demo, and a summary', () => {
  const steps = planSession(fresh());
  assert.deepEqual(steps.map(s => s.type), ['greet', 'miccheck', 'lesson', 'summary']);
  assert.equal(steps[2].skillId, 'r4');
  assert.ok(steps[2].isNew && steps[2].demo);
});

test('a good round speeds up, two bad rounds slow down', () => {
  const p = fresh(), s = SKILL_BY_ID.rl;
  assert.equal(afterLessonRound(p, s, 64, m(92)).decision, 'faster');
  afterLessonRound(p, s, 64, m(40));
  const r = afterLessonRound(p, s, 64, m(40));
  assert.equal(r.decision, 'slower');
  assert.equal(r.nextBpm, 60);
});

test('a very good round at target makes the test ready', () => {
  const p = fresh(), s = SKILL_BY_ID.r4;
  assert.ok(afterLessonRound(p, s, targetOf(p, s), m(90)).testReady);
});

test('passing a test masters the skill and moves the path on', () => {
  const p = fresh(), s = SKILL_BY_ID.r4;
  afterTest(p, s, 80, m(90), true);
  assert.ok(store.skillState(p, 'r4').mastered);
  assert.equal(p.skillIdx, 1);
  assert.equal(store.currentSkill(p).id, 'l4');
});

test('a pillow lowers the target tempo', () => {
  const p = fresh(); p.settings.surface = 'pillow';
  assert.equal(targetOf(p, SKILL_BY_ID.r4), 72);
});
