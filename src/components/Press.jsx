import { useEffect, useRef, useState } from 'react';
import { clamp, damp, easeOff, lerp, onFrame, pointer, ramp, reduced } from '../lib/motion.js';
import { patiently, whenNeeded } from '../lib/ready.js';
import { isLight, useLight } from '../lib/theme.js';
import { film } from '../gl/film.js';
import Cracked from './Cracked.jsx';
import Decrypt from './Decrypt.jsx';

const FRAMES = 24;
// framed as the camera frames it: the full width, or on a very wide screen the middle 37% of the height; the rods run on past the picture
const asFilmed = (w, h, W, H) => ({ s: Math.min(W / w, H / h / 0.374), stretch: true });
// how far the platen is down at p, the way through the section. It stays down: Inside.jsx opens the crack from here.
const pushOf = (p) => ramp(p, 0.06, 0.52);

// Scrolling lowers the press on to the glass letters. A click slams it.
export default function Press() {
  const root = useRef(null);
  const canvas = useRef(null);
  const slam = useRef(() => {});
  const still = useRef(null);
  const crack = useRef(null);
  const [beat, setBeat] = useState(0);
  const [live, setLive] = useState(false);
  const [flat, setFlat] = useState(false); // no 3D here, or it was taken away
  const light = useLight();

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const cancel = whenNeeded(root.current, () =>
      import('../gl/PressScene.js').then(async ({ PressScene }) => {
        if (dead) return;
        const el = canvas.current;
        const s = await patiently(() => new PressScene(el), () => { if (!dead) setFlat(true); });
        await s.load();
        if (dead) { s.dispose(); return; }
        setFlat(false);
        let sole = 3.4, hit = 0, shake = 0, seen = false, pressed = false, cx = 0, cy = 0;
        const frame = (t, dt) => {
          const r = root.current.getBoundingClientRect();
          const p = reduced ? 0.42 : clamp(-r.top / (r.height - innerHeight));
          const down = pushOf(p);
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
          ease(dt);
        };
        const ease = easeOff((q) => { s.q = q; s.resize(el.clientWidth, el.clientHeight); });
        const lost = (e) => { e.preventDefault(); setLive(false); setFlat(true); };
        el.addEventListener('webglcontextlost', lost);
        el.addEventListener('webglcontextrestored', () => { if (!dead) { setLive(true); setFlat(false); } });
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
      }).catch(() => setFlat(true)));
    return () => {
      dead = true;
      cancel();
      cleanup();
    };
  }, []);

  // the words follow the scroll with or without 3D, and the second line cracks along with the glass
  useEffect(() => {
    if (reduced) return undefined;
    let shown = -1;
    return onFrame(() => {
      const r = root.current.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) return;
      const p = clamp(-r.top / (r.height - innerHeight));
      const b = p < 0.32 ? 0 : 1;
      if (b !== shown) setBeat((shown = b));
      crack.current?.break(ramp(p, 0.6, 0.95));
    });
  }, []);

  useEffect(() => {
    if (!flat) return undefined;
    const draw = film(still.current, `press-${light ? 'light' : 'dark'}`, FRAMES, asFilmed);
    if (reduced) { draw(0.94); return undefined; }
    let down = 0, hit = 0;
    slam.current = () => { hit = 0.35; };
    return onFrame((_, dt) => {
      const r = root.current.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) return;
      hit -= dt;
      const want = hit > 0 ? 1 : pushOf(clamp(-r.top / (r.height - innerHeight)));
      draw((down = damp(down, want, hit > 0 ? 30 : 10, dt)));
    });
  }, [flat, light]);

  const lines = ['Here’s what I do to software.', 'I press until the weak spots show.'];
  return (
    <section ref={root} className={`press ${live ? 'is-live' : ''} ${flat ? 'is-flat' : ''} ${reduced ? 'is-still' : ''}`} data-section="The press" data-tone="page">
      <div className="press__stage">
        <canvas ref={canvas} aria-hidden="true" data-cursor="Slam it" onClick={() => slam.current()} />
        {flat && <canvas ref={still} className="press__film" aria-hidden="true" />}
        <div className="press__words">
          {lines.map((l, i) => <h2 key={l} className={(reduced ? i === 1 : beat === i) ? 'is-on' : ''}>{i ? <Cracked ref={crack} text={l} run={beat === i} /> : <Decrypt text={l} run={beat === i} />}</h2>)}
        </div>
      </div>
    </section>
  );
}
