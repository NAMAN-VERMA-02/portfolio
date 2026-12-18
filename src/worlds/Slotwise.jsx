import { useEffect, useRef, useState } from 'react';
import { pickers, plans } from '../data/slotwise.json';
import '../styles/demos.css';

const cold = [226, 226, 219], hot = [242, 106, 27], burnt = [126, 42, 6];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const heat = (v) => `rgb(${(v < 0.62 ? mix(cold, hot, v / 0.62) : mix(hot, burnt, (v - 0.62) / 0.38)).join()})`;

// The benchmark's floor seen from above: 20 aisles, 1,600 racks, shaded by the picks each rack served (log scale).
export default function Slotwise() {
  const canvas = useRef(null);
  const [plan, setPlan] = useState(plans[3]);
  const [crew, setCrew] = useState(0);

  useEffect(() => {
    const el = canvas.current, g = el.getContext('2d');
    const draw = () => {
      const r = Math.min(devicePixelRatio || 1, 2), w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      el.width = w * r;
      el.height = h * r;
      g.setTransform(r, 0, 0, r, 0, 0);
      const ux = w / 60, uy = h / 43;
      for (let a = 0; a < 20; a++) for (let side = 0; side < 2; side++) for (let y = 0; y < 40; y++) {
        g.fillStyle = heat(parseInt(plan.racks[(a * 2 + side) * 40 + y], 16) / 15);
        g.fillRect((a * 3 + side * 2) * ux + 0.5, h - (y + 3) * uy + 0.5, ux - 1, uy - 1);
      }
      g.fillStyle = '#191917';
      g.fillRect(0.5, h - uy * 1.4, ux * 3 - 1, uy * 1.2);
    };
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [plan]);

  const best = Math.max(...plans.map((p) => p.rate[crew]));
  return (
    <div className="sl">
      <div className="sl__floor">
        <canvas ref={canvas} role="img" aria-label={`Warehouse floor with products placed: ${plan.name}`} />
        <p>The desk is bottom left. Darker racks are picked from more.</p>
      </div>
      <div className="sl__side">
        <div>
          <p id="sl-how">Where products live</p>
          <div className="sl__set" role="group" aria-labelledby="sl-how">{plans.map((p) => <button key={p.id} type="button" aria-pressed={p === plan} onClick={() => setPlan(p)}>{p.name}</button>)}</div>
        </div>
        <div>
          <p id="sl-who">Pickers on the floor</p>
          <div className="sl__set sl__set--row" role="group" aria-labelledby="sl-who">{pickers.map((n, i) => <button key={n} type="button" aria-pressed={i === crew} onClick={() => setCrew(i)}>{n}</button>)}</div>
        </div>
        <dl aria-live="polite">
          <div><dt>Walk per order</dt><dd>{plan.walk}<small>m</small></dd></div>
          <div><dt>Waiting per order</dt><dd>{Math.round(plan.wait[crew])}<small>s</small></dd></div>
        </dl>
        <div className="sl__race">
          <p>Picks per picker, per hour</p>
          {plans.map((p) => <p key={p.id} className={`${p === plan ? 'is-on' : ''} ${p.rate[crew] === best ? 'is-best' : ''}`}><span>{p.name}</span><i style={{ '--v': p.rate[crew] / 175 }} /><b>{Math.round(p.rate[crew])}</b></p>)}
        </div>
      </div>
    </div>
  );
}
