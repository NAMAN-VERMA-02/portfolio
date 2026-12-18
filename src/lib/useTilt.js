import { useEffect, useRef } from 'react';
import { clamp, damp, finePointer, onFrame, pointer, reduced } from './motion.js';

// Turns an element a few degrees towards the cursor. Sets --rx and --ry; idle or off-screen it costs nothing.
export function useTilt(max = 9) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer || reduced) return undefined;
    let seen = false, box = null, x = 0, y = 0, age = 0;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; box = null; });
    io.observe(el);
    const off = onFrame((_, dt) => {
      if (!seen) return;
      age += dt;
      if (!box || age > 0.4) { box = el.getBoundingClientRect(); age = 0; }
      const gx = clamp((pointer.x - box.left - box.width / 2) / innerWidth, -0.6, 0.6) * 2 * max;
      const gy = clamp((pointer.y - box.top - box.height / 2) / innerHeight, -0.6, 0.6) * -2 * max;
      const nx = damp(x, gx, 5, dt), ny = damp(y, gy, 5, dt);
      if (Math.abs(nx - x) + Math.abs(ny - y) < 0.004) return;
      x = nx;
      y = ny;
      el.style.setProperty('--ry', `${x.toFixed(2)}deg`);
      el.style.setProperty('--rx', `${y.toFixed(2)}deg`);
    });
    return () => { off(); io.disconnect(); };
  }, [max]);
  return ref;
}
