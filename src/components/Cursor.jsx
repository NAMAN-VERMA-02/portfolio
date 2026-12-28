import { useEffect, useRef, useState } from 'react';
import { damp, finePointer, onFrame, pointer, reduced, view } from '../lib/motion.js';
import Fiducial from './Fiducial.jsx';

// A crash-test target that rolls as you move, opens into a ring over links and names the action where that helps.
export default function Cursor() {
  const mark = useRef(null);
  const ring = useRef(null);
  const [{ mode, label }, set] = useState({ mode: '', label: '' });

  useEffect(() => {
    if (!finePointer) return undefined;
    const root = document.documentElement;
    const p = { x: pointer.x, y: pointer.y, a: 0, s: 0, lx: pointer.x, ly: pointer.y, seenAt: view.y };
    const read = (target) => {
      const el = target?.closest?.('[data-cursor], a, button, input, textarea, label, [role="slider"]');
      if (!el) set({ mode: '', label: '' });
      else if (el.matches('input:not([type=range]), textarea')) set({ mode: 'text', label: '' });
      else if (el.dataset.cursor === 'lens') set({ mode: 'gone', label: '' }); // the lens is the cursor there
      else if (el.dataset.cursor === 'none') set({ mode: '', label: '' });
      else set({ mode: el.dataset.cursor ? 'label' : 'link', label: el.dataset.cursor || '' });
    };
    const off = onFrame((_, dt) => {
      if (!pointer.seen) return;
      root.classList.add('has-cursor');
      const vx = pointer.x - p.lx, vy = pointer.y - p.ly;
      p.lx = pointer.x;
      p.ly = pointer.y;
      p.x = damp(p.x, pointer.x, reduced ? 60 : 13, dt);
      p.y = damp(p.y, pointer.y, reduced ? 60 : 13, dt);
      p.a += vx * 1.6;
      p.s = damp(p.s, Math.min(0.45, Math.hypot(vx, vy) / 90), 12, dt);
      const dir = Math.atan2(pointer.y - p.y, pointer.x - p.x);
      mark.current.style.transform = `translate(${pointer.x}px,${pointer.y}px) rotate(${reduced ? 0 : p.a}deg)`;
      ring.current.style.transform = `translate(${p.x}px,${p.y}px)`;
      ring.current.firstChild.style.transform = `rotate(${dir}rad) scale(${1 + p.s},${1 - p.s})`;
      // the page can move under a cursor that stands still
      if (Math.abs(view.y - p.seenAt) > 24) { p.seenAt = view.y; read(document.elementFromPoint(pointer.x, pointer.y)); }
    });
    const over = (e) => read(e.target);
    const press = (e) => root.classList.toggle('is-pressing', e.type === 'pointerdown');
    const leave = () => set({ mode: 'gone', label: '' });
    document.addEventListener('pointerover', over);
    root.addEventListener('pointerleave', leave);
    ['pointerdown', 'pointerup', 'pointercancel'].forEach((t) => addEventListener(t, press));
    return () => {
      off();
      root.classList.remove('has-cursor', 'is-pressing');
      document.removeEventListener('pointerover', over);
      root.removeEventListener('pointerleave', leave);
      ['pointerdown', 'pointerup', 'pointercancel'].forEach((t) => removeEventListener(t, press));
    };
  }, []);

  if (!finePointer) return null;
  return (
    <div className={`cursor is-${mode || 'rest'}`} aria-hidden="true">
      <div ref={ring} className="cursor__ring"><i /><span>{label}</span></div>
      <div ref={mark} className="cursor__mark"><Fiducial solid /></div>
    </div>
  );
}
