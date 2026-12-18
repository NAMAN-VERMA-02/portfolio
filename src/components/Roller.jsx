import { useEffect, useRef, useState } from 'react';
import { clamp, damp, onFrame, reduced, scrollTo, view } from '../lib/motion.js';
import { scrollMax, sectionAt } from '../lib/sections.js';
import { isLight } from '../lib/theme.js';
import Wheel from './Wheel.jsx';

// The scroller: a wheel that rolls down the edge as you read. Drag it to scrub, click it to roll back up.
export default function Roller() {
  const btn = useRef(null);
  const spin = useRef(null);
  const pct = useRef(null);
  const drag = useRef(null);
  const [name, setName] = useState('');

  useEffect(() => {
    const el = btn.current;
    let y = null, angle = 0, speed = 0, last = scrollY, idle = 0, size = 0, H = 0, shown = '', ink = '', end = null, live = null, per = -1;
    const fit = () => { size = el.offsetWidth; H = innerHeight; };
    fit();
    addEventListener('resize', fit);
    const off = onFrame((t, dt) => {
      const s = view.y, d = s - last;
      last = s;
      const p = clamp(s / scrollMax());
      const goal = 84 + p * (H - 84 - size - 20);
      y = y === null ? goal : damp(y, goal, 16, dt);
      speed = damp(speed, d / Math.max(dt, 0.001), 9, dt);
      angle += ((reduced ? 0 : 9) + speed * 0.16) * dt;
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      spin.current.style.transform = `rotate(${(reduced ? p * 360 : angle).toFixed(1)}deg)`;

      const here = sectionAt(s + y + size / 2);
      const tone = here?.tone === 'dark' || here?.tone === 'light' ? here.tone : isLight() ? 'light' : 'dark';
      if (tone !== ink) el.dataset.on = ink = tone;
      const label = sectionAt(s + H * 0.4)?.name || '';
      if (label !== shown) setName((shown = label));
      const now = Math.round(p * 100);
      if (now !== per) pct.current.textContent = `${(per = now)}%`;
      const landed = p > 0.992;
      if (landed !== end) el.classList.toggle('is-end', (end = landed));
      idle = Math.abs(d) > 0.5 || drag.current ? 0 : idle + dt;
      const on = idle < 1.4 || landed;
      if (on !== live) el.classList.toggle('is-live', (live = on));
    });
    return () => {
      off();
      removeEventListener('resize', fit);
    };
  }, []);

  return (
    <button
      ref={btn}
      type="button"
      className="roller"
      aria-label="Back to top"
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { from: e.clientY, grip: e.clientY - e.currentTarget.getBoundingClientRect().top, moved: false };
      }}
      onPointerMove={(e) => {
        const g = drag.current;
        if (!g) return;
        if (Math.abs(e.clientY - g.from) > 5) g.moved = true;
        if (g.moved) scrollTo(clamp((e.clientY - g.grip - 84) / (innerHeight - 104 - e.currentTarget.offsetWidth)) * scrollMax(), true);
      }}
      onPointerUp={() => { setTimeout(() => { drag.current = null; }); }}
      onPointerCancel={() => { drag.current = null; }}
      onClick={() => { if (!drag.current?.moved) scrollTo(0); }}
    >
      <span className="roller__spin" ref={spin}><Wheel /></span>
      <svg className="roller__up" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5.5 11 12 4.5 18.5 11" /></svg>
      <span className="roller__label" aria-hidden="true">{name && <b>{name}</b>}<i ref={pct}>0%</i></span>
    </button>
  );
}
