import { useEffect, useRef, useState } from 'react';
import { onFrame, reduced } from '../lib/motion.js';
import { COLS, ROWS, createFleet, isShelf, stations } from './pibt.js';

export default function Swarmgrid() {
  const canvas = useRef(null);
  const out = useRef(null);
  const [count, setCount] = useState(60);

  useEffect(() => {
    const el = canvas.current, g = el.getContext('2d');
    const fleet = createFleet(count);
    let w = 0, c = 0, clock = 0, seen = false, n = 0;
    const pt = (cell) => [((cell % COLS) + 0.5) * c, (Math.floor(cell / COLS) + 0.5) * c];
    const box = (x, y, bw, bh, r, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      g.roundRect(x - (bw * c) / 2, y - (bh * c) / 2, bw * c, bh * c, r * c);
      g.fill();
    };
    const draw = (k) => {
      g.clearRect(0, 0, w, c * ROWS);
      const out_ = new Set(fleet.robots.filter((r) => r.job > 0).map((r) => r.home));
      for (let i = 0; i < COLS * ROWS; i++) {
        if (!isShelf(i) || out_.has(i)) continue;
        const [x, y] = pt(i);
        box(x, y, 0.8, 0.8, 0.14, '#b9c6ea');
        box(x, y, 0.56, 0.08, 0, '#92a5d8');
      }
      stations.forEach((s) => box(...pt(s), 1.9, 0.92, 0.25, '#7fd1b4'));
      const e = k * k * (3 - 2 * k);
      for (const r of fleet.robots) {
        const [ax, ay] = pt(r.from), [bx, by] = pt(r.at);
        const x = ax + (bx - ax) * e, y = ay + (by - ay) * e;
        if (r.job > 0) box(x, y, 0.94, 0.94, 0.16, '#6f88cf');
        box(x, y, 0.64, 0.6, 0.2, '#fffaf1');
        box(x, y - c * 0.03, 0.46, 0.3, 0.1, '#33291f');
        const eye = r.job > 0 ? '#8ff0cf' : '#ffb79c';
        box(x - c * 0.1, y - c * 0.03, 0.08, 0.13, 0.03, eye);
        box(x + c * 0.1, y - c * 0.03, 0.08, 0.13, 0.03, eye);
      }
    };
    const ro = new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = el.clientWidth;
      c = w / COLS;
      el.width = w * d;
      el.height = c * ROWS * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      draw(1);
    });
    ro.observe(el);
    const io = new IntersectionObserver(([v]) => { seen = v.isIntersecting; });
    io.observe(el);
    const off = reduced ? () => {} : onFrame((_, dt) => {
      if (!seen) return;
      clock += dt / 0.3;
      if (clock >= 1) {
        clock %= 1;
        const d = fleet.step();
        if (d !== n) out.current.textContent = n = d;
      }
      draw(clock);
    });
    return () => { off(); ro.disconnect(); io.disconnect(); };
  }, [count]);

  return (
    <div className="sg">
      <canvas ref={canvas} role="img" aria-label={`${count} small robots carrying shelves to picking stations without colliding`} />
      <div className="sg__bar">
        <label>Robots <b>{count}</b><input type="range" min="10" max="110" step="5" value={count} onChange={(e) => setCount(Number(e.target.value))} /></label>
        <p><b ref={out} key={count}>0</b> orders delivered</p>
      </div>
    </div>
  );
}
