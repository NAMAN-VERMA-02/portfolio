import { useEffect, useRef } from 'react';
import { clamp, damp, onFrame, reduced } from '../lib/motion.js';
import { photos } from '../data/photos.js';

// A native sideways scroller that moves along as the page scrolls past, and that you can throw with the mouse. Frames lean with speed.
export default function Filmstrip() {
  const el = useRef(null);

  useEffect(() => {
    const s = el.current;
    let down = false, lx = 0, v = 0, last = s.scrollLeft, lean = 0, seen = false, pulled = null;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(s);
    const on = {
      pointerdown(e) {
        if (e.pointerType !== 'mouse' || e.button) return;
        down = true;
        lx = e.clientX;
        v = 0;
        s.setPointerCapture(e.pointerId);
      },
      pointermove(e) {
        if (!down) return;
        v = lx - e.clientX;
        lx = e.clientX;
        s.scrollLeft += v;
      },
      pointerup() { down = false; },
      pointercancel() { down = false; },
    };
    Object.entries(on).forEach(([k, f]) => s.addEventListener(k, f));
    const off = reduced ? () => {} : onFrame((_, dt) => {
      if (!seen) { pulled = null; return; }
      const r = s.getBoundingClientRect(), pull = ((innerHeight - r.top) / (innerHeight + r.height)) * (s.scrollWidth - s.clientWidth) * 0.6;
      if (pulled !== null && !down) s.scrollLeft += pull - pulled;
      pulled = pull;
      if (!down && Math.abs(v) > 0.3) {
        s.scrollLeft += v;
        v = damp(v, 0, 3.2, dt);
      }
      const next = damp(lean, clamp((s.scrollLeft - last) * 0.12, -5, 5), 8, dt);
      last = s.scrollLeft;
      if (Math.abs(next - lean) > 0.004) s.style.setProperty('--lean', `${next.toFixed(2)}deg`);
      lean = next;
    });
    return () => {
      off();
      io.disconnect();
      Object.entries(on).forEach(([k, f]) => s.removeEventListener(k, f));
    };
  }, []);

  return (
    <div ref={el} className="film" tabIndex={0} role="region" aria-label="Photos of Naman, scrolls sideways" data-cursor="Throw it">
      {photos.map((p) => (
        <figure key={p.src}>
          <img src={p.src} width={p.w} height={p.h} alt={p.alt} loading="lazy" draggable="false" />
          <figcaption>{p.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
