import { memo, useCallback, useEffect, useRef, useState } from 'react';
import cases from '../data/snapfind.json';
import { reduced, view } from '../lib/motion.js';
import { covered } from '../lib/sections.js';

// The project's own 100 test screenshots and queries, with the place each search gave the right one (eval/results.json;
// 0 means not in the first ten).
const modes = [
  { id: 2, label: 'By keyword' },
  { id: 3, label: 'By meaning' },
  { id: 4, label: 'Both merged' },
];
const hit = (c, m) => c[m] > 0 && c[m] <= 3;
const tour = ['c10', 'o02', 'e03', 'u01', 'p03', 'c08'].map((id) => cases.findIndex((c) => c[0] === id));
const place = (n) => (n ? `number ${n}` : 'not found');

// kept apart, so that typing a letter doesn't go through a hundred screenshots again
const Wall = memo(function Wall({ mode, it, total, pick }) {
  return (
    <div className="sf__wall" role="group" aria-label={`100 test screenshots, ${total} of them found in the top three`}>
      {cases.map((x, i) => (
        <button key={x[0]} type="button" tabIndex={-1} aria-label={x[1]} className={`${hit(x, mode) ? 'is-hit' : ''} ${i === it ? 'is-it' : ''}`} style={{ backgroundPosition: `${((i % 10) / 9) * 100}% ${(((i / 10) | 0) / 9) * 100}%` }} onClick={() => pick(i)} />
      ))}
    </div>
  );
});

export default function Snapfind() {
  const box = useRef(null);
  const [mode, setMode] = useState(3);
  const [at, setAt] = useState(tour[0]);
  const [typed, setTyped] = useState(reduced ? 99 : 0);
  const [on, setOn] = useState(false);
  const [mine, setMine] = useState(false); // the visitor picked a screenshot, so the tour stops
  const c = cases[at], ready = typed >= c[1].length;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.intersectionRatio > 0.3), { threshold: [0, 0.3] });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  // type the search, show what it finds, move on to the next
  useEffect(() => {
    if (!on || reduced) return undefined;
    if (!ready) { const id = setInterval(() => { if (!covered(box.current, view.y)) setTyped((n) => n + 1); }, 34); return () => clearInterval(id); }
    if (mine) return undefined;
    const id = setTimeout(() => { setAt(tour[(tour.indexOf(at) + 1) % tour.length]); setTyped(0); }, 4600);
    return () => clearTimeout(id);
  }, [on, ready, at, mine]);

  const pick = useCallback((i) => { setMine(true); setAt(i); setTyped(reduced ? 99 : 0); }, []);
  const total = cases.filter((x) => hit(x, mode)).length;
  return (
    <div ref={box} className={`sf ${ready ? 'is-ready' : ''}`}>
      <div className="sf__room"><Wall mode={mode} it={ready ? at : -1} total={total} pick={pick} /></div>
      <div className="sf__ask">
        <p className="sf__bar"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg><span className="sr-only">{c[1]}</span><span aria-hidden="true">{c[1].slice(0, typed)}<i /></span></p>
        <figure className="sf__found" key={c[0]}>
          <img src={`/snap/${c[0]}.webp`} alt={`The screenshot that answers “${c[1]}”`} />
          <figcaption>By keyword: <b className={hit(c, 2) ? '' : 'is-no'}>{place(c[2])}</b>. By meaning: <b className={hit(c, 3) ? '' : 'is-no'}>{place(c[3])}</b>.</figcaption>
        </figure>
      </div>
      <div className="sf__sum">
        <p aria-live="polite"><b>{total}</b> of 100 searches put the right screenshot in the top three.</p>
        <div className="sf__modes" role="group" aria-label="Search mode">{modes.map((m) => <button type="button" key={m.id} aria-pressed={m.id === mode} onClick={() => setMode(m.id)}>{m.label}</button>)}</div>
      </div>
    </div>
  );
}
