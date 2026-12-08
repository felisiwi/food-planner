// The cooking clock. Pure functions: no screen, no storage, so they can be tested.
//
// A session is one cook:
//   { recipe, options, startedAt, done: { id: ms }, extra: { id: minutes },
//     skipped: { id: true }, added: [{ id, before, title, hands, timer }], notes: { id: text } }
// Timers are stored as "when the step was ticked", never as a countdown, so a
// locked phone or a reload can't lose time.

const MIN = 60000;

export const newSession = (recipe, options, now) => ({ recipe, options, startedAt: now, done: {}, extra: {}, skipped: {}, added: [], notes: {} });

// The recipe's steps with your own added jobs slotted in and timer changes applied.
export function stepsFor(recipe, session, learned = {}) {
  const steps = recipe.steps(session.options).map((s) => ({ ...s }));
  for (const a of session.added || []) {
    const i = steps.findIndex((s) => s.id === a.before);
    steps.splice(i < 0 ? steps.length : i, 0, { ...a, jobs: [], mine: true, timerLabel: a.title });
  }
  return steps.map((s) => ({
    ...s,
    hands: s.hands || 0,
    // This cook's change wins, then what you changed last time.
    timer: s.timer ? Math.max(1, s.timer + (session.extra[s.id] ?? learned[s.id] ?? 0)) : 0,
    after: (s.after || []).filter((id) => !session.skipped[id]),
  })).filter((s) => !session.skipped[s.id]);
}

// Gives every step a predicted start and end. Done steps use the real time; the
// rest are laid out one after another from now, because you have one pair of hands.
export function schedule(steps, session, now) {
  const end = {};
  let free = now;
  return steps.map((s) => {
    const doneAt = session.done[s.id];
    if (doneAt) {
      end[s.id] = doneAt + s.timer * MIN;
      return { ...s, done: true, doneAt, startAt: doneAt - s.hands * MIN, endAt: end[s.id] };
    }
    // A job that waits on something not ticked yet can't start before that is predicted to end.
    const waits = Math.max(0, ...s.after.map((id) => end[id] ?? 0));
    const startAt = Math.max(free, waits);
    free = startAt + s.hands * MIN;
    end[s.id] = free + s.timer * MIN;
    return { ...s, done: false, startAt, endAt: end[s.id] };
  });
}

// What to show right now.
export function view(planned, session, now) {
  const ready = (s) => s.after.every((id) => {
    const dep = planned.find((p) => p.id === id);
    return !dep || (dep.done && dep.endAt <= now);
  });
  const todo = planned.filter((s) => !s.done);
  const current = todo.find(ready) || null;
  return {
    current,
    next: todo.find((s) => s !== current) || null,
    timers: planned.filter((s) => s.done && s.timer && s.endAt > now).sort((a, b) => a.endAt - b.endAt),
    rung: planned.filter((s) => s.done && s.timer && s.endAt <= now),
    finishAt: planned.length ? Math.max(...planned.map((s) => s.endAt)) : now,
    over: !todo.length,
  };
}

// What a finished cook teaches the next one: timer changes and your notes.
export function record(session, now) {
  return { recipe: session.recipe, options: session.options, startedAt: session.startedAt, endedAt: now,
    done: session.done, extra: session.extra, skipped: Object.keys(session.skipped), added: session.added, notes: session.notes };
}

export function learnedFrom(log, recipeId) {
  const extra = {};
  const notes = {};
  const mine = log.filter((x) => x.recipe === recipeId);
  for (const r of mine) {
    Object.assign(extra, r.extra);
    for (const [id, text] of Object.entries(r.notes || {})) if (text) notes[id] = text;
  }
  // Jobs you added last time, so a missing step gets noticed before you start.
  return { extra, notes, added: (mine.at(-1)?.added || []).map((a) => a.title) };
}
