import { useEffect, useRef, useState } from 'react';
import { clamp, damp, lerp, onFrame, pointer, ramp, reduced } from '../lib/motion.js';
import { whenNeeded } from '../lib/ready.js';
import { isLight } from '../lib/theme.js';
import Decrypt from './Decrypt.jsx';

// Scrolling lowers the press on to the glass letters. A click slams it.
export default function Press() {
  const root = useRef(null);
  const canvas = useRef(null);
  const slam = useRef(() => {});
  const [beat, setBeat] = useState(0);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const cancel = whenNeeded(root.current, () =>
      import('../gl/PressScene.js').then(async ({ PressScene }) => {
        if (dead) return;
        const el = canvas.current;
        const s = new PressScene(el);
        await s.load();
        if (dead) { s.dispose(); return; }
        let sole = 3.4, hit = 0, shake = 0, seen = false, pressed = false, shown = -1, cx = 0, cy = 0;
        const frame = (t, dt) => {
          const r = root.current.getBoundingClientRect();
          const p = reduced ? 0.42 : clamp(-r.top / (r.height - innerHeight));
          const down = ramp(p, 0.06, 0.46) * (1 - ramp(p, 0.6, 0.7));
          const want = Math.min(lerp(3.4, 0.1, down), hit > 0 ? 0.04 : 9);
          // it comes down with weight and lets go at once
          sole = reduced ? 0.3 : damp(sole, want, want < sole ? (hit > 0 ? 34 : 9) : 11, dt);
          hit = Math.max(0, hit - dt);
          shake = damp(shake, 0, 6, dt);
          const touching = sole < 0.9;
          if (pressed && !touching) s.kick();
          pressed = touching;
          cx = damp(cx, pointer.seen ? (pointer.x / innerWidth) * 2 - 1 : Math.sin(t * 0.4) * 0.5, 4, dt);
          cy = damp(cy, pointer.seen ? 1 - (pointer.y / innerHeight) * 2 : 0, 4, dt);
          s.shared.uLight.value = isLight() ? 1 : 0;
          s.step(dt, t, { sole, px: reduced ? 0 : cx, py: reduced ? 0 : cy, shake });
          s.render();
          const b = p < 0.34 ? 0 : p < 0.66 ? 1 : 2;
          if (b !== shown) setBeat((shown = b));
        };
        const size = () => { s.resize(el.clientWidth, el.clientHeight); frame(0, 0.016); };
        const ro = new ResizeObserver(size);
        ro.observe(el);
        const io = new IntersectionObserver(([v]) => { seen = v.isIntersecting; });
        io.observe(el);
        slam.current = () => { if (hit <= 0) { hit = 0.2; shake = 1; } };
        const off = reduced ? () => {} : onFrame((t, dt) => { if (seen) frame(t, dt); });
        setLive(true);
        cleanup = () => {
          off();
          ro.disconnect();
          io.disconnect();
          s.dispose();
        };
      }).catch(() => { /* no WebGL: the words still stand */ }));
    return () => {
      dead = true;
      cancel();
      cleanup();
    };
  }, []);

  const lines = ['Here’s what I do to software.', 'I press until the weak spots show.', 'Then I show you what held.'];
  return (
    <section ref={root} className={`press ${live ? 'is-live' : ''} ${reduced ? 'is-still' : ''}`} data-section="The press" data-tone="page">
      <div className="press__stage">
        <canvas ref={canvas} aria-hidden="true" data-cursor="Slam it" onClick={() => slam.current()} />
        <div className="press__words">
          {lines.map((l, i) => <h2 key={l} className={beat === i || (reduced && i === 2) ? 'is-on' : ''}><Decrypt text={l} run={beat === i} /></h2>)}
        </div>
      </div>
    </section>
  );
}
