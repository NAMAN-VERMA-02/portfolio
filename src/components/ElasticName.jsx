import { useEffect, useRef } from 'react';
import { damp, finePointer, onFrame, pointer, reduced } from '../lib/motion.js';

// Letters share a fixed total width. Push on one and it widens while its neighbours give way.
// `load` (0..1) is read every frame: under load every letter narrows and shakes loose.
export default function ElasticName({ lines, load }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    const rows = [...el.querySelectorAll('.name__row')].map((r) => [...r.querySelectorAll('b')].map((n) => ({ n, w: 100, g: 800 })));
    if (reduced) return undefined;
    let box = null;
    const measure = () => { box = rows.map((r) => r.map(({ n }) => { const b = n.getBoundingClientRect(); return [b.left + b.width / 2, b.top + scrollY + b.height / 2]; })); };
    document.fonts.ready.then(measure);
    addEventListener('resize', measure);
    const off = onFrame((t, dt) => {
      if (!box || scrollY > innerHeight * 1.6) return;
      const l = load.current;
      rows.forEach((row, i) => {
        const pull = row.map((_, k) => {
          if (!finePointer || !pointer.seen) return 0;
          const dx = (pointer.x - box[i][k][0]) / (innerWidth * 0.09);
          const dy = (pointer.y + scrollY - box[i][k][1]) / (innerHeight * 0.2);
          return Math.exp(-dx * dx - dy * dy);
        });
        const mean = pull.reduce((a, b) => a + b, 0) / row.length;
        row.forEach((c, k) => {
          c.w = damp(c.w, 100 + (pull[k] - mean) * 34 - l * 22, 11, dt);
          c.g = damp(c.g, 800 - pull[k] * 420 - l * 300, 11, dt);
          c.n.style.fontVariationSettings = `"wdth" ${c.w.toFixed(1)}, "wght" ${c.g.toFixed(0)}`;
          const s = Math.sin(k * 12.9 + i * 4.1);
          c.n.style.transform = l > 0.002 ? `translate(${s * l * 2.4 + Math.sin(t * 40 + k * 7) * l * 0.8}vw, ${Math.cos(k * 7.7) * l * 5}vh) rotate(${s * l * 9}deg)` : '';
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
