import { useEffect, useRef, useState } from 'react';
import { clamp, onFrame, reduced } from '../lib/motion.js';
import { useSeen } from './useSeen.js';
import plan from '../data/loadwise.json';
import '../styles/demos.css';

// The project's own demo day (synthetic orders): three trucks, 222 boxes, 44 auctions, as the solver left them.
const STOPS = ['#ffb35c', '#f58f63', '#df6f78', '#b55f95', '#8560ad', '#5c6cbd', '#3f86c4'];
const shade = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join()})`;
const FACES = STOPS.map((c) => [c, shade(c, 0.8), shade(c, 0.62)]);
const title = (n) => n.toUpperCase();

// Back to front for an eye at +x +y +z. Two boxes that differ both ways never overlap on screen, so they need no order.
function backToFront(boxes) {
  const behind = (a, b) => a[0] + a[3] <= b[0] || a[1] + a[4] <= b[1] || a[2] + a[5] <= b[2];
  const out = [], done = new Set();
  const visit = (i) => {
    if (done.has(i)) return;
    done.add(i);
    boxes.forEach((b, k) => { if (k !== i && behind(b, boxes[i]) && !behind(boxes[i], b)) visit(k); });
    out.push(i);
  };
  boxes.forEach((_, i) => visit(i));
  return out;
}

export default function Loadwise() {
  const [ref, seen] = useSeen(0.3);
  const canvas = useRef(null);
  const [which, setWhich] = useState(0);
  const truck = plan.trucks[which], total = truck.boxes.length;
  const [n, setN] = useState(total);
  const [play, setPlay] = useState(0);
  const [lot, setLot] = useState(0);
  const at = useRef(total);
  at.current = n;

  const draw = useRef(() => {});
  useEffect(() => {
    const el = canvas.current, g = el.getContext('2d'), order = backToFront(truck.boxes), [L, W, H] = truck.size;
    draw.current = (count, drop = 0) => {
      const r = Math.min(devicePixelRatio || 1, 2), w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (el.width !== Math.round(w * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, w, h);
      const c = 0.87, s = 0.42, k = Math.min((w - 24) / ((L + W) * c), (h - 24) / ((L + W) * s + H));
      const ox = (w - (L - W) * c * k) / 2, oy = (h + (H - (L + W) * s) * k) / 2;
      const P = (x, y, z) => [ox + (x - y) * c * k, oy + (x + y) * s * k - z * k];
      const poly = (fill, ...p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
      const wire = (a, pts) => { g.strokeStyle = `rgba(242,194,48,${a})`; g.lineWidth = 1.4; pts.forEach(([p, q]) => { g.beginPath(); g.moveTo(...P(...p)); g.lineTo(...P(...q)); g.stroke(); }); };
      poly('#151a22', P(0, 0, 0), P(L, 0, 0), P(L, W, 0), P(0, W, 0));
      poly('#10151c', P(0, 0, 0), P(0, W, 0), P(0, W, H), P(0, 0, H));
      poly('#0d1218', P(0, 0, 0), P(L, 0, 0), P(L, 0, H), P(0, 0, H));
      wire(0.45, [[[0, 0, 0], [L, 0, 0]], [[0, 0, 0], [0, W, 0]], [[0, 0, 0], [0, 0, H]]]);
      for (const i of order) {
        if (i >= count) continue;
        const [x, y, z0, l, b, t, stop, fragile] = truck.boxes[i], z = z0 + (i === count - 1 ? drop : 0), f = FACES[(stop - 1) % 7];
        g.strokeStyle = 'rgba(11,14,20,.75)';
        g.lineWidth = 0.8;
        poly(f[1], P(x, y + b, z), P(x + l, y + b, z), P(x + l, y + b, z + t), P(x, y + b, z + t)); g.stroke();
        poly(f[2], P(x + l, y, z), P(x + l, y + b, z), P(x + l, y + b, z + t), P(x + l, y, z + t)); g.stroke();
        poly(f[0], P(x, y, z + t), P(x + l, y, z + t), P(x + l, y + b, z + t), P(x, y + b, z + t)); g.stroke();
        if (fragile) { g.strokeStyle = 'rgba(11,14,20,.55)'; for (let q = 1; q < 5; q++) { g.beginPath(); g.moveTo(...P(x + (l * q) / 5, y, z + t)); g.lineTo(...P(x + (l * q) / 5, y + b, z + t)); g.stroke(); } }
      }
      wire(0.95, [[[0, W, 0], [0, W, H]], [[L, 0, 0], [L, 0, H]], [[L, W, 0], [L, W, H]], [[0, W, 0], [L, W, 0]], [[L, 0, 0], [L, W, 0]], [[0, 0, H], [L, 0, H]], [[0, W, H], [L, W, H]], [[0, 0, H], [0, W, H]], [[L, 0, H], [L, W, H]]]);
    };
    const ro = new ResizeObserver(() => draw.current(at.current));
    ro.observe(el);
    return () => ro.disconnect();
  }, [truck]);

  useEffect(() => draw.current(n), [n, truck]);
  // loading: one box after another drops into the place the packer gave it
  useEffect(() => {
    if (!play || !seen) return undefined;
    let t = 0;
    const off = onFrame((_, dt) => {
      t += dt * 24;
      const i = Math.min(total, Math.floor(t) + 1), k = clamp(t - i + 1);
      if (i !== at.current) setN(i);
      draw.current(i, (1 - k) * (1 - k) * 120);
      if (t >= total) { off(); setPlay(0); }
    });
    return off;
  }, [play, seen, total]);
  useEffect(() => { if (seen && !reduced) setPlay(1); }, [seen]);

  const pick = (i) => { setWhich(i); setN(reduced ? plan.trucks[i].boxes.length : 1); setPlay(reduced ? 0 : Date.now()); };
  const o = plan.orders[lot];
  return (
    <div ref={ref} className="lw">
      <div className="lw__yard">
        <canvas ref={canvas} role="img" aria-label={`${title(truck.name)} with ${n} of ${total} boxes loaded`} />
        <div className="lw__bar">
          <div className="row" role="group" aria-label="Truck">{plan.trucks.map((t, i) => <button key={t.name} type="button" className="wbtn" aria-pressed={i === which} onClick={() => pick(i)}>{title(t.name)}</button>)}</div>
          <label>Box {n} of {total}<input type="range" min="1" max={total} value={n} onChange={(e) => { setPlay(0); setN(Number(e.target.value)); }} /></label>
        </div>
        <p className="lw__load">{truck.used}% full by volume, {truck.kg.toLocaleString('en-IN')} of {truck.maxKg.toLocaleString('en-IN')} kg, {truck.km} km. Colour is the stop: orange comes off first.</p>
      </div>
      <div className="lw__sale">
        <p><b>Order {o.id}</b><span>{o.kg} kg to {o.to}</span></p>
        <ul aria-live="polite">
          {o.bids.map(([who, cost, why]) => <li key={who} className={who === o.won ? 'is-won' : ''}><b>{title(who)}</b><span>{cost === null ? 'declines' : `₹${cost}`}</span><small>{who === o.won ? `wins: ${why}` : why}</small></li>)}
        </ul>
        {!o.won && <p>No truck could take it.</p>}
        <button type="button" className="wbtn wbtn--fill" onClick={() => setLot((lot + 1) % plan.orders.length)}>Next auction</button>
      </div>
    </div>
  );
}
