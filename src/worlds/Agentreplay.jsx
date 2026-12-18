import { useState } from 'react';
import { useTilt } from '../lib/useTilt.js';

const Reel = ({ cx }) => (
  <g className="ar__reel" style={{ transformOrigin: `${cx}px 96px` }}>
    <circle cx={cx} cy="96" r="25" fill="#f2ead8" />
    <circle cx={cx} cy="96" r="17" fill="#4a3a2e" />
    {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x={cx - 2.6} y="73" width="5.2" height="12" rx="1.4" fill="#f2ead8" transform={`rotate(${a} ${cx} 96)`} />)}
    <circle cx={cx} cy="96" r="6" fill="#0b1d1f" />
  </g>
);

export default function Agentreplay() {
  const [changed, setChanged] = useState(false);
  const [n, setN] = useState(0);
  const tilt = useTilt(15);
  const go = (c) => { setChanged(c); setN(n + 1); };
  return (
    <div className={`ar ${changed ? 'is-changed' : ''}`} ref={tilt}>
      <div className="ar__case">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ '--i': i }} />)}
      <svg key={n} className="ar__tape" viewBox="0 0 300 190" role="img" aria-label="A cassette labelled baseline.jsonl">
        <rect x="2" y="2" width="296" height="186" rx="12" fill="#f2ead8" />
        <rect x="2" y="150" width="296" height="38" rx="12" fill="#e2d7bd" />
        <path d="M62 188 78 152H222L238 188Z" fill="#cfc3a8" />
        <rect x="20" y="16" width="260" height="42" rx="5" fill="#ff8a3d" />
        <text x="34" y="43" fontSize="18" fill="#0b1d1f" fontFamily="ui-monospace, Consolas, monospace">{changed ? 'candidate.jsonl' : 'baseline.jsonl'}</text>
        <text x="258" y="44" fontSize="20" fontWeight="800" fill="#0b1d1f">{changed ? 'B' : 'A'}</text>
        <rect x="62" y="66" width="176" height="60" rx="30" fill="#0b1d1f" />
        <path d="M112 74H188V118H112Z" fill="#4a3a2e" />
        <Reel cx={102} /><Reel cx={198} />
        {[[14, 14], [286, 14], [14, 176], [286, 176]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#b9ae96" />)}
      </svg></div>
      <div className="ar__track" aria-live="polite" key={`t${n}`}>
        <ol>
          <li><code>search_files</code></li>
          <li className={changed ? 'is-miss' : ''}><code>read_file</code>{changed && <span>never called</span>}</li>
          <li><code>answer</code></li>
        </ol>
        <i className="ar__head" aria-hidden="true" />
      </div>
      <p className="ar__verdict" key={`v${n}`}>{changed ? 'Changed' : 'Same'}<span>{changed ? '2 of 3 checks failed, exit code 1' : 'Replayed offline, exit code 0'}</span></p>
      <div className="ar__keys">
        <button type="button" className="wbtn" aria-pressed={!changed} onClick={() => go(false)}>Replay the recording</button>
        <button type="button" className="wbtn" aria-pressed={changed} onClick={() => go(true)}>Test a changed agent</button>
      </div>
    </div>
  );
}
