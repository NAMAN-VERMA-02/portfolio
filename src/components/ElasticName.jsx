import { useEffect, useRef } from 'react';
import { damp, finePointer, onFrame, pointer, reduced, view } from '../lib/motion.js';

// Letters share a fixed total width. Push on one and it widens while its neighbours give way.
// `load` (0..1) is read every frame: under load every letter narrows and shakes loose.
export default function ElasticName({ lines, load }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    const rows = [...el.querySelectorAll('.name__row')].map((r) => [...r.querySelectorAll('b')].map((n) => ({ n, w: 100, g: 800, font: '', move: '' })));
    if (reduced) return undefined;
    let box = null;
    const measure = () => { box = rows.map((r) => r.map(({ n }) => { const b = n.getBoundingClientRect(); return [b.left + b.width / 2, b.top + scrollY + b.height / 2]; })); };
    document.fonts.ready.then(measure);
    addEventListener('resize', measure);
    const off = onFrame((t, dt) => {
      const l = load.current;
      if (!box || l >= 1) return; // gone by now: nothing to lay out
      rows.forEach((row, i) => {
        const pull = row.map((_, k) => {
          if (!finePointer || !pointer.seen) return 0;
          const dx = (pointer.x - box[i][k][0]) / (innerWidth * 0.09);
          const dy = (pointer.y + view.y - box[i][k][1]) / (innerHeight * 0.2);
          return Math.exp(-dx * dx - dy * dy);
        });
        const mean = pull.reduce((a, b) => a + b, 0) / row.length;
        row.forEach((c, k) => {
          c.w = damp(c.w, 100 + (pull[k] - mean) * 34 - l * 22, 11, dt);
          c.g = damp(c.g, 800 - pull[k] * 420 - l * 300, 11, dt);
          // redrawing letters this size is slow, so only when the change would show, and never on a phone, where each one costs a layout
          const font = `"wdth" ${Math.round(c.w * 2) / 2}, "wght" ${Math.round(c.g / 10) * 10}`;
          if (finePointer && font !== c.font) c.n.style.fontVariationSettings = c.font = font;
          const s = Math.sin(k * 12.9 + i * 4.1);
          const move = l > 0.002 ? `translate(${s * l * 2.4 + Math.sin(t * 40 + k * 7) * l * 0.8}vw, ${Math.cos(k * 7.7) * l * 5}vh) rotate(${s * l * 9}deg)` : '';
          if (move !== c.move) c.n.style.transform = c.move = move;
        });
      });
    });
    return () => {
      off();
      removeEventListener('resize', measure);
    };
  }, [load]);

  return (
    <h1 ref={root} className="name" aria-label={lines.join(' ')}>
      {lines.map((l) => <span key={l} className="name__row" aria-hidden="true">{[...l].map((c, i) => <b key={i}>{c}</b>)}</span>)}
    </h1>
  );
}
