import { useState } from 'react';
import { useSeen } from './useSeen.js';

// Top-3 hits out of 100 queries, from eval/results.json.
const modes = [
  { id: 'keyword', label: 'By keyword', hits: 75 },
  { id: 'semantic', label: 'By meaning', hits: 95 },
  { id: 'hybrid', label: 'Both merged', hits: 89 },
];
// a fixed shuffle, so the lit tiles look like a wall of screenshots and not a progress bar
const order = Array.from({ length: 100 }, (_, i) => (i * 37 + 11) % 100);

export default function Snapfind() {
  const [ref, seen] = useSeen(0.3);
  const [mode, setMode] = useState(modes[1]);
  return (
    <div ref={ref} className="sf">
      <p className="sf__bar"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>is my train seat confirmed</p>
      <div className="sf__wall" role="img" aria-label={`${mode.hits} of 100 test screenshots found in the top three results`}>
        {order.map((o, i) => (
          <i key={i} className={`k${i % 5} ${seen && o < mode.hits ? 'is-hit' : ''}`} style={{ transitionDelay: `${((i % 20) + Math.floor(i / 20) * 3) * 14}ms` }}><s /><s /><s /></i>
        ))}
      </div>
      <p className="sf__sum" aria-live="polite"><b>{mode.hits}</b> of 100 searches put the right screenshot in the top three.</p>
      <div className="sf__modes" role="group" aria-label="Search mode">{modes.map((m) => <button type="button" key={m.id} aria-pressed={m === mode} onClick={() => setMode(m)}>{m.label}</button>)}</div>
    </div>
  );
}
