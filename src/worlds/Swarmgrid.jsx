import { useEffect, useRef, useState } from 'react';
import { easeOff, onFrame, reduced, view } from '../lib/motion.js';
import { sectionOf } from '../lib/sections.js';
import { COLS, ROWS, createFleet, isShelf, stations } from './pibt.js';

const POD = ['#d3dcf7', '#a3b4e6', '#8398d6'];
const HELD = ['#7f93dd', '#5d73c8', '#475cb0'];
const BOT = ['#f4896b', '#e2674a', '#bf4c33'];
const PAD = ['#8fdcc0', '#6cc4a5', '#5bb194'];

// The same planner output, drawn as a small isometric floor on a plain 2D canvas.
export default function Swarmgrid() {
  const canvas = useRef(null);
  const out = useRef(null);
  const [count, setCount] = useState(60);

  useEffect(() => {
    const el = canvas.current, screen = el.getContext('2d');
    let g = screen;
    const fleet = createFleet(count);
    const shelves = Array.from({ length: COLS * ROWS }, (_, i) => i).filter(isShelf);
    let w = 0, h = 0, u = 0, ox = 0, oy = 0, ratio = 1, q = 1, art = null, clock = 0, seen = false, n = 0;
    const X = (x, y) => ox + (x - y) * u;
    const Y = (x, y, z) => oy + (x + y) * u * 0.5 - z * u;
    const poly = (fill, ...p) => {
      g.fillStyle = fill;
      g.beginPath();
      for (let i = 0; i < p.length; i += 3) (i ? g.lineTo : g.moveTo).call(g, X(p[i], p[i + 1]), Y(p[i], p[i + 1], p[i + 2]));
      g.fill();
    };
    // a box centred on x, y with half-width r, from z to z + h
    const block = (x, y, z, r, h, c) => {
      const a = x - r, b = x + r, d = y - r, e = y + r, t = z + h;
      poly(c[1], a, e, z, b, e, z, b, e, t, a, e, t);
      poly(c[2], b, d, z, b, e, z, b, e, t, b, d, t);
      poly(c[0], a, d, t, b, d, t, b, e, t, a, e, t);
    };
    const pod = (x, y, z, c = POD) => {
      block(x, y, z, 0.4, 0.66, c);
      for (const h of [0.31]) poly(c === POD ? '#7d92d2' : '#34479a', x - 0.4, y + 0.4, z + h, x + 0.4, y + 0.4, z + h, x + 0.4, y + 0.4, z + h + 0.05, x - 0.4, y + 0.4, z + h + 0.05);
    };
    const robot = (x, y, busy) => {
      block(x, y, 0, 0.36, 0.5, BOT);
      poly('#33291f', x - 0.28, y + 0.361, 0.12, x + 0.28, y + 0.361, 0.12, x + 0.28, y + 0.361, 0.4, x - 0.28, y + 0.361, 0.4);
      const c = busy ? '#8ff0cf' : '#ffe9c9';
      for (const e of [-0.12, 0.08]) poly(c, x + e, y + 0.362, 0.18, x + e + 0.08, y + 0.362, 0.18, x + e + 0.08, y + 0.362, 0.34, x + e, y + 0.362, 0.28);
    };
    // Every kind of thing is drawn once into its own small picture; a frame is then a few hundred cheap stamps.
    const picture = (pw, ph, paint) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(pw * ratio);
      c.height = Math.ceil(ph * ratio);
      g = c.getContext('2d');
      g.scale(ratio, ratio);
      paint();
      g = screen;
      return { c, pw, ph };
    };
    const thing = (paint) => {
      const keep = [ox, oy];
      [ox, oy] = [u * 1.1, u * 1.6];
      const p = picture(u * 2.2, u * 2.4, paint);
      [ox, oy] = keep;
      return p;
    };
    const prepare = () => {
      art = {
        floor: picture(w, h, () => {
          const M = 0.6, R = COLS - 1 + M, B = ROWS - 1 + M;
          poly('#cdb995', -M, B, -0.45, R, B, -0.45, R, B, 0, -M, B, 0);
          poly('#bda783', R, -M, -0.45, R, B, -0.45, R, B, 0, R, -M, 0);
          poly('#ecdfc8', -M, -M, 0, R, -M, 0, R, B, 0, -M, B, 0);
          stations.forEach((s) => block(s % COLS, (s / COLS) | 0, 0, 0.48, 0.06, PAD));
        }),
        pod: thing(() => pod(0, 0, 0)),
        idle: thing(() => robot(0, 0, false)),
        busy: thing(() => { robot(0, 0, true); pod(0, 0, 0.52, HELD); }),
      };
    };
    const stamp = (p, x, y) => g.drawImage(p.c, X(x, y) - u * 1.1, Y(x, y, 0) - u * 1.6, p.pw, p.ph);
    const draw = (k) => {
      g.clearRect(0, 0, w, h);
      g.drawImage(art.floor.c, 0, 0, w, h);
      const away = new Set(fleet.robots.filter((r) => r.job > 0).map((r) => r.home));
      const items = shelves.filter((i) => !away.has(i)).map((i) => ({ x: i % COLS, y: (i / COLS) | 0, d: (i % COLS) + ((i / COLS) | 0), p: art.pod }));
      const e = k * k * (3 - 2 * k);
      for (const r of fleet.robots) {
        const x = (r.from % COLS) + ((r.at % COLS) - (r.from % COLS)) * e;
        const fy = (r.from / COLS) | 0, y = fy + (((r.at / COLS) | 0) - fy) * e;
        items.push({ x, y, d: x + y + 0.02, p: r.job > 0 ? art.busy : art.idle });
      }
      items.sort((a, b) => a.d - b.d);
      for (const i of items) stamp(i.p, i.x, i.y);
    };
    const size = () => {
      ratio = Math.min(devicePixelRatio || 1, 2) * q;
      w = el.clientWidth;
      h = el.clientHeight;
      if (!w || !h) return; // a hidden pane has no size
      u = Math.min(w / (COLS + ROWS + 0.4), (h - 4) / ((COLS + ROWS) / 2 + 2));
      ox = w / 2 - ((COLS - ROWS) / 2) * u;
      oy = (h - ((COLS + ROWS) / 2) * u) / 2 + u * 0.95;
      el.width = w * ratio;
      el.height = h * ratio;
      screen.setTransform(ratio, 0, 0, ratio, 0, 0);
      prepare();
      draw(1);
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(([v]) => { seen = v.intersectionRatio > 0.2; }, { threshold: [0, 0.2, 0.25] });
    io.observe(el);
    // on the home page the next section slides over this one, which the observer can't see
    const world = el.closest('.world');
    const covered = () => {
      const s = world && sectionOf(world);
      return s && s.bottom - view.y < innerHeight * 0.25;
    };
    const ease = easeOff((v) => { q = v; size(); });
    const off = reduced ? () => {} : onFrame((_, dt) => {
      if (!seen || !art || covered()) return;
      ease(dt);
      clock += dt / 0.34;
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
