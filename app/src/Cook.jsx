// The Cook tab: one job at a time, timers that ring, and a record of each cook.
import { useEffect, useRef, useState } from 'react';
import { useDoc } from './claude.js';
import { RECIPES } from '../../lib/recipes.mjs';
import { newSession, stepsFor, schedule, view, record, learnedFrom } from '../../lib/cook.mjs';

const MIN = 60000;
const clock = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const countdown = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Beeps and vibrates while `ringing`. Browsers only allow sound after a tap, so
// unlock() is called from the buttons.
function useAlarm(ringing) {
  const ctx = useRef(null);
  const [sound, setSound] = useState(false);
  const unlock = () => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx.current ||= new Ctx();
    ctx.current.resume().then(() => setSound(true), () => {});
  };
  const beep = () => {
    const c = ctx.current;
    if (!c) return;
    for (const t of [0, 0.25, 0.5]) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.4;
      osc.connect(gain).connect(c.destination);
      osc.start(c.currentTime + t);
      osc.stop(c.currentTime + t + 0.15);
    }
    navigator.vibrate?.([200, 100, 200]);
  };
  useEffect(() => {
    if (!ringing) return;
    beep();
    const id = setInterval(beep, 2000);
    return () => clearInterval(id);
  }, [ringing, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  return { sound, unlock, test: () => { unlock(); setTimeout(beep, 100); } };
}

// Stops the phone screen switching off mid-cook, where the browser allows it.
function useAwake(on) {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock = null;
    let live = true;
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => {
        if (!live) { l.release(); return; }
        lock = l;
        setAwake(true);
        l.addEventListener('release', () => setAwake(false));
      }, () => setAwake(false));
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => { live = false; document.removeEventListener('visibilitychange', ask); lock?.release(); setAwake(false); };
  }, [on]);
  return awake;
}

export default function Cook({ db }) {
  const [session, setSession] = useDoc(db, 'cook', {});
  const [log, setLog] = useDoc(db, 'cooklog', []);
  const [now, setNow] = useState(Date.now());
  const recipe = RECIPES.find((r) => r.id === session?.recipe);
  const learned = learnedFrom(log, recipe?.id || RECIPES[0].id);

  useEffect(() => {
    if (!recipe) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [!!recipe]); // eslint-disable-line react-hooks/exhaustive-deps

  const planned = recipe ? schedule(stepsFor(recipe, session, learned.extra), session, now) : [];
  const v = recipe ? view(planned, session, now) : null;
  // An alarm stops mattering once you've ticked a step that was waiting for it.
  const ringing = v ? v.rung.filter((s) => !session.heard?.[s.id] && !planned.some((p) => p.done && p.after.includes(s.id))) : [];
  const alarm = useAlarm(ringing.length > 0);
  const awake = useAwake(!!recipe);

  if (!recipe) return <Start log={log} learned={learned} alarm={alarm} onStart={(r, options) => { alarm.unlock(); setNow(Date.now()); setSession(newSession(r.id, options, Date.now())); }} />;

  const change = (patch) => setSession({ ...session, ...patch });
  const without = (obj, id) => { const next = { ...obj }; delete next[id]; return next; };
  const tick = (id) => { alarm.unlock(); const t = Date.now(); setNow(t); change({ done: { ...session.done, [id]: t } }); };
  const untick = (id) => change({ done: without(session.done, id), heard: without(session.heard || {}, id) });
  const skip = (id) => change({ skipped: { ...session.skipped, [id]: true } });
  // More or less cooking time. Remembered for next time.
  const longer = (id, mins) => change({ extra: { ...session.extra, [id]: (session.extra[id] ?? learned.extra[id] ?? 0) + mins }, heard: without(session.heard || {}, id) });
  // You did it before you ticked it. Moves the start, not the cooking time.
  const earlier = (id) => change({ done: { ...session.done, [id]: session.done[id] - MIN } });
  const note = (id, text) => change({ notes: { ...session.notes, [id]: text } });
  const finish = () => { setLog([...log, record(session, Date.now())].slice(-30)); setSession({}); };

  const left = planned.filter((s) => !s.done).length;

  return (
    <div className="cook">
      <p className="cook-meta">
        <b>{recipe.name}</b> · {v.over ? 'all steps done' : `${left} steps left, done about ${clock(v.finishAt)}`}
      </p>
      {!alarm.sound && <button className="btn big cook-wide" onClick={alarm.test}>Tap to turn alarm sound on</button>}

      {ringing.map((s) => (
        <div key={s.id} className="ring" role="alert">
          <b>Time’s up: {s.timerLabel || s.title}</b>
          <div className="row-actions">
            <button className="btn primary big" onClick={() => change({ heard: { ...(session.heard || {}), [s.id]: true } })}>Stop alarm</button>
            <button className="btn big" onClick={() => longer(s.id, Math.ceil((now - s.endAt) / MIN) + 3)}>3 more minutes</button>
          </div>
        </div>
      ))}

      {v.over ? (
        <section className="now">
          <h2 className="now-t">Cooked. How did it go?</h2>
          <label className="field-l" htmlFor="cook-note">Anything to remember next time?</label>
          <textarea id="cook-note" className="meals" value={session.notes.overall || ''} onChange={(e) => note('overall', e.target.value)} />
          <button className="btn primary big cook-wide" onClick={finish}>Save this cook</button>
        </section>
      ) : v.current ? (
        <section className="now" aria-live="polite">
          <span className="now-k">Now</span>
          <h2 className="now-t">{v.current.title}</h2>
          <ul className="now-jobs">{v.current.jobs.map((j) => <li key={j}>{j}</li>)}</ul>
          {learned.notes[v.current.id] && <p className="now-last">Last time you noted: {learned.notes[v.current.id]}</p>}
          <button className="btn primary big cook-wide" onClick={() => tick(v.current.id)}>
            {v.current.timer ? `Done, start ${v.current.timer} min timer` : 'Done'}
          </button>
          <div className="now-more">
            <button className="link" onClick={() => skip(v.current.id)}>Skip this step</button>
          </div>
        </section>
      ) : (
        <section className="now">
          <span className="now-k">Now</span>
          <h2 className="now-t">Nothing to do yet</h2>
          <p className="item-sub">Waiting for a timer. Next: {v.next?.title.toLowerCase()} at about {v.next && clock(v.next.startAt)}.</p>
          {v.next && <button className="link" onClick={() => tick(v.next.id)}>I’ve already done it</button>}
        </section>
      )}

      {v.timers.length > 0 && (
        <>
          <h3 className="h3">Meanwhile, cooking by itself</h3>
          {v.timers.map((s) => (
            <div key={s.id} className="tm">
              <div className="tm-top">
                <span>{s.timerLabel || s.title}</span>
                <span><b className="tm-n">{countdown(s.endAt - now)}</b> left</span>
              </div>
              <div className="tm-top">
                <span className="item-sub">until {clock(s.endAt)}</span>
                <span className="tm-b">
                  <button className="chip" onClick={() => longer(s.id, -1)}>−1 min</button>
                  <button className="chip" onClick={() => longer(s.id, 1)}>+1 min</button>
                </span>
              </div>
              <button className="link" onClick={() => earlier(s.id)}>It started a minute earlier</button>
            </div>
          ))}
        </>
      )}

      {v.next && v.current && <p className="note">After this: {v.next.title.toLowerCase()}, about {clock(v.next.startAt)}.</p>}

      <details className="all">
        <summary>All steps</summary>
        <ol className="ing">
          {planned.map((s) => (
            <li key={s.id} className={'ing-row' + (s.done ? ' have' : '')}>
              <label className="ing-label">
                <input type="checkbox" checked={s.done} onChange={() => (s.done ? untick(s.id) : tick(s.id))} />
                <span>{s.title}</span>
              </label>
              <span className="ing-amt">{clock(s.done ? s.doneAt : s.startAt)}{s.timer ? ` · ${s.timer} min` : ''}</span>
              <input
                className="input step-note" aria-label={`Note for ${s.title}`} placeholder="Note for next time"
                value={session.notes[s.id] || ''} onChange={(e) => note(s.id, e.target.value)}
              />
            </li>
          ))}
        </ol>
      </details>

      <AddJob onAdd={(title, mins) => change({ added: [...session.added, { id: 'mine-' + Date.now(), before: v.current?.id || v.next?.id, title, hands: 2, timer: mins || 0 }] })} />
      <StopCook onStop={() => setSession({})} />
    </div>
  );
}

function Start({ log, learned, alarm, onStart }) {
  const recipe = RECIPES[0];
  const [choice, setChoice] = useState(recipe.choice.options[0]);
  const [got, setGot] = useState({});
  const options = { [recipe.choice.key]: choice };
  const planned = schedule(stepsFor(recipe, newSession(recipe.id, options, 0), learned.extra), { done: {} }, 0);
  const mins = Math.round(Math.max(...planned.map((s) => s.endAt)) / MIN);
  const cooks = log.filter((r) => r.recipe === recipe.id);
  return (
    <div className="cook">
      <section className="now">
        <h2 className="now-t">{recipe.name}</h2>
        <p className="item-sub">{recipe.portions} portions · about {Math.floor(mins / 60)} hr {mins % 60} min</p>
        <p>{recipe.result}</p>
        <span className="field-l">{recipe.choice.label}</span>
        <div className="seg" role="group" aria-label={recipe.choice.label}>
          {recipe.choice.options.map((o) => (
            <button key={o} className="seg-b" data-pressed={o === choice ? '' : undefined} aria-pressed={o === choice} onClick={() => setChoice(o)}>{o}</button>
          ))}
        </div>
      </section>

      {learned.notes.overall && <p className="now-last">From last time: {learned.notes.overall}</p>}
      {learned.added.length > 0 && <p className="now-last">Last time you added: {learned.added.join(', ')}</p>}
      {cooks.length > 0 && <p className="note">Cooked {cooks.length} {cooks.length === 1 ? 'time' : 'times'} here. Your timer changes are already applied.</p>}

      <h3 className="h3">Get it all out first</h3>
      <ul className="ing">
        {recipe.getOut.map((g) => (
          <li key={g} className={'ing-row' + (got[g] ? ' have' : '')}>
            <label className="ing-label">
              <input type="checkbox" checked={!!got[g]} onChange={(e) => setGot({ ...got, [g]: e.target.checked })} />
              <span>{g}</span>
            </label>
          </li>
        ))}
      </ul>

      <button className="btn big cook-wide" onClick={alarm.test}>Test the alarm</button>
      <button className="btn primary big cook-wide" onClick={() => onStart(recipe, options)}>Start cooking</button>
      <p className="note">Keep this screen open while you cook. The alarm can’t ring if the phone is locked or you’re in another app.</p>
    </div>
  );
}

function AddJob({ onAdd }) {
  const [title, setTitle] = useState('');
  const [mins, setMins] = useState('');
  const add = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim(), Math.max(0, parseInt(mins, 10) || 0));
    setTitle('');
    setMins('');
  };
  return (
    <form className="add-row" onSubmit={add}>
      <input className="input" aria-label="Add a job" placeholder="Add a job" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="input add-min" aria-label="Timer in minutes" placeholder="min" inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)} />
      <button className="btn" type="submit">Add</button>
    </form>
  );
}

function StopCook({ onStop }) {
  const [sure, setSure] = useState(false);
  return (
    <p className="note">
      <button className="link" onClick={() => (sure ? onStop() : setSure(true))}>{sure ? 'Tap again to throw this cook away' : 'Stop this cook'}</button>
    </p>
  );
}
