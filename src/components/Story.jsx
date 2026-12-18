import { useEffect, useState } from 'react';
import { sha256 } from '../lib/hash.js';

// The case study itself. Every project gets the same four parts; case.css prints them on that project's own material:
// a pull request, a receipt, kitchen tickets, a ledger and so on.
const partsOf = (p) => [
  { id: 'why', title: 'The problem', items: [p.why] },
  { id: 'built', title: 'What I built', items: p.built },
  { id: 'held', title: 'What held', items: p.held, figures: p.figures },
  { id: 'open', title: 'Not tested or not there yet', items: p.open },
];

// Abhed keeps a hash-chained record, so its case study is one: each hash covers the part's text and the hash before it.
function useChain(parts, on) {
  const [chain, setChain] = useState([]);
  useEffect(() => {
    if (!on) return undefined;
    let live = true;
    (async () => {
      const out = [];
      for (const s of parts) out.push(await sha256((out.at(-1) || '') + s.title + s.items.join('')));
      if (live) setChain(out);
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  return chain;
}

export default function Story({ project: p }) {
  const parts = partsOf(p);
  const chain = useChain(parts, p.slug === 'abhed');
  return (
    <div className="story wrap">
      <div className="story__sheet">
        {parts.map((s, i) => (
          <section key={s.id} className={`story__part story__${s.id}`}>
            <h2>{s.title}</h2>
            <div className="story__body">
              {s.figures && <dl className="figures">{s.figures.map(([v, what]) => <div key={v} style={{ '--v': parseFloat(v) }}><dt>{what}</dt><dd>{v}</dd></div>)}</dl>}
              <ul>{s.items.map((t) => <li key={t}><span>{t}</span></li>)}</ul>
            </div>
            {chain[i] && <p className="story__hash"><span>{i ? `after ${chain[i - 1].slice(0, 12)}` : 'first entry'}</span><span>sha-256 {chain[i].slice(0, 24)}…</span></p>}
          </section>
        ))}
      </div>
    </div>
  );
}
