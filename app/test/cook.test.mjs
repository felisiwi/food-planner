import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, stepsFor, schedule, view, record, learnedFrom } from '../../lib/cook.mjs';
import { RECIPES } from '../../lib/recipes.mjs';

const toad = RECIPES[0];
const MIN = 60000;
const T = 1_000_000_000_000;
const plan = (s, now, learned) => schedule(stepsFor(toad, s, learned), s, now);
const at = (p, id) => p.find((x) => x.id === id);

test('every step waits only on steps listed before it', () => {
  for (const tins of toad.choice.options) {
    const seen = new Set();
    for (const s of toad.steps({ tins })) {
      for (const id of s.after || []) assert.ok(seen.has(id), `${s.id} waits on ${id}`);
      assert.ok(!seen.has(s.id), `duplicate ${s.id}`);
      seen.add(s.id);
    }
  }
});

test('two tins finish sooner than one', () => {
  const end = (tins) => view(plan(newSession('toad', { tins }, T), T), null, T).finishAt;
  assert.ok(end(2) < end(1) - 30 * MIN);
});

test('running late moves the later steps', () => {
  const s = newSession('toad', { tins: 1 }, T);
  const before = at(plan(s, T), 'batter1').startAt;
  const late = at(plan(s, T + 7 * MIN), 'batter1').startAt;
  assert.equal(late - before, 7 * MIN);
});

test('ticking a step starts its timer from the real time', () => {
  const s = newSession('toad', { tins: 1 }, T);
  s.done = { oven: T, batter: T, chop: T, saus1: T + 20 * MIN };
  const now = T + 21 * MIN;
  const p = plan(s, now);
  assert.equal(at(p, 'saus1').endAt, T + 32 * MIN);
  const v = view(p, s, now);
  assert.equal(v.current.id, 'onions', 'does the next free job while sausages cook');
  assert.deepEqual(v.timers.map((t) => t.id), ['saus1']);
  assert.ok(at(p, 'batter1').startAt >= T + 32 * MIN, 'batter waits for the sausages');
});

test('changing a timer, skipping and adding a job', () => {
  const s = newSession('toad', { tins: 1 }, T);
  s.extra = { saus1: 5 };
  s.skipped = { onions: true };
  s.added = [{ id: 'x1', before: 'saus1', title: 'Fry the mince', hands: 2, timer: 8 }];
  const p = plan(s, T);
  assert.equal(at(p, 'saus1').timer, 17);
  assert.equal(at(p, 'onions'), undefined);
  assert.deepEqual(at(p, 'gravy').after, [], 'nothing waits on a skipped step');
  assert.ok(p.indexOf(at(p, 'x1')) === p.indexOf(at(p, 'saus1')) - 1);
});

test('the next cook remembers timer changes and notes', () => {
  const s = newSession('toad', { tins: 1 }, T);
  s.extra = { batter1: 4 };
  s.notes = { batter1: 'needed longer' };
  s.added = [{ id: 'x1', title: 'Fry the mince' }];
  const learned = learnedFrom([record(s, T)], 'toad');
  const next = newSession('toad', { tins: 1 }, T);
  assert.equal(at(plan(next, T, learned.extra), 'batter1').timer, 32);
  assert.equal(learned.notes.batter1, 'needed longer');
  assert.deepEqual(learned.added, ['Fry the mince']);
  next.extra = { batter1: 0 };
  assert.equal(at(plan(next, T, learned.extra), 'batter1').timer, 28, 'this cook can set it back');
});
