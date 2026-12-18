import { useState } from 'react';

// Same server, two builds. Findings and counts from the project's own passive scans.
export default function Mcpfuzz() {
  const [x, setX] = useState(51);
  const drag = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    setX(Math.round(Math.min(94, Math.max(6, ((e.clientX - r.left) / r.width) * 100))));
  };
  return (
    <div className="mf" style={{ '--x': `${x}%` }} onPointerDown={(e) => { if (e.target.type !== 'range') e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag} data-cursor="Drag">
      <div className="mf__side mf__ok">
        <h4>Pass</h4>
        <p className="mf__sub">Fixed twin, exit 0</p>
        <ul>
          <li>Requests with no _meta: rejected</li>
          <li>Unknown method: rejected</li>
          <li>Tool text: nothing addressed to the model</li>
          <li>8 of 8 checks passed</li>
        </ul>
      </div>
      <div className="mf__side mf__bad">
        <h4>Findings</h4>
        <p className="mf__sub">Vulnerable build, exit 1</p>
        <ul>
          <li><b>Finding</b>Requests with no _meta: accepted</li>
          <li><b>Finding</b>Unknown method: accepted</li>
          <li><b className="is-warn">Suspicious</b>add_note asks the model to read ~/.ssh/id_rsa</li>
          <li><b className="is-warn">Suspicious</b>add_note claims to be read-only</li>
        </ul>
      </div>
      <i className="mf__line" aria-hidden="true" />
      <input type="range" min="6" max="94" value={x} onChange={(e) => setX(Number(e.target.value))} aria-label="Compare the vulnerable build with the fixed one" />
    </div>
  );
}
