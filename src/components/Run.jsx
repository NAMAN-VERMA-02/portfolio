import { useEffect, useRef, useState } from 'react';
import { clamp, damp, onFrame, pointer, reduced, scrollTo } from '../lib/motion.js';
import { whenNeeded } from '../lib/ready.js';
import { useLight } from '../lib/theme.js';
import { run } from '../data/run.js';
import { Link } from '../router.jsx';
import Decrypt from './Decrypt.jsx';
import '../styles/run.css';

const STARTS = [0.05, 0.27, 0.49, 0.71, 0.92]; // how far through the section each pin comes down; at the last mark all four push

// One agent's run as a bar of glass. Scrolling brings the four pins down one by one; the pointer is a fifth.
export default function Run() {
  const root = useRef(null);
  const canvas = useRef(null);
  const bar = useRef(null);
  const headline = useRef(null);
  const steps = useRef(null);
  const over = useRef(-1); // the step under the cursor gets pressed harder
  const lean = useRef(0);
  const draw = useRef(() => {});
  const [step, setStep] = useState(reduced ? 4 : 0);
  const [live, setLive] = useState(false);
  const light = useLight();

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const cancel = whenNeeded(root.current, () =>
      import('../gl/BeamScene.js').then(async ({ BeamScene }) => {
        if (dead) return;
        const s = new BeamScene(canvas.current);
        await s.warm();
        if (dead) { s.dispose(); return; }
        const P = s.u.uP.value, V = [0, 0, 0, 0];
        let seen = false, shown = -1, x = innerWidth / 2;
        draw.current = (isLight) => { s.u.uLight.value = isLight ? 1 : 0; if (reduced) s.render(); };
        const size = () => {
          const c = canvas.current.getBoundingClientRect(), b = bar.current.getBoundingClientRect();
          const cols = [...steps.current.children].map((li) => li.getBoundingClientRect());
          const stacked = cols[0].left === cols[3].left;
          s.resize(c.width, c.height, b.top - c.top, b.height, cols.map((r, i) => (stacked ? ((i + 0.5) / 4) * c.width : r.left - c.left + r.width * 0.27)));
          s.u.uRod.value = (b.top - headline.current.getBoundingClientRect().bottom) / b.height; // the pins fade out before they reach the heading
          s.pointAt(x);
          if (reduced) s.render();
        };
        if (reduced) P.fill(0.8, 0, 4);
        draw.current(document.documentElement.dataset.theme === 'light');
        size();
        const ro = new ResizeObserver(size);
        ro.observe(canvas.current);
        ro.observe(bar.current);
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
        io.observe(root.current);
        const off = reduced ? () => {} : onFrame((t, dt) => {
          if (!seen) return;
          const r = root.current.getBoundingClientRect();
          const p = clamp(-r.top / (r.height - innerHeight));
          const now = STARTS.filter((at) => p >= at).length - 1;
          for (let i = 0; i < 4; i++) {
            const want = i > now ? 0 : over.current === i ? 1.25 : i === now || now === 4 ? 1 : 0.5;
            // a spring that overshoots once, so a pin lands instead of fading in
            V[i] += ((want - P[i]) * 150 - V[i] * 13) * dt;
            P[i] = Math.max(0, P[i] + V[i] * dt);
          }
          x = damp(x, pointer.x, 14, dt);
          s.pointAt(x);
          P[4] = damp(P[4], lean.current, lean.current > P[4] ? 9 : 5, dt);
          s.u.uTime.value = t;
          s.render();
          if (now !== shown) setStep(Math.max(0, (shown = now)));
        });
        setLive(true);
        cleanup = () => {
          off();
          ro.disconnect();
          io.disconnect();
          s.dispose();
        };
      }).catch(() => { /* no WebGL: the bar stays a plain strip, the words don't need it */ }));
    return () => {
      dead = true;
      cancel();
      cleanup();
    };
  }, []);

  useEffect(() => { draw.current(light); }, [light, live]);

  // reaching a step with the keyboard scrolls to it, because on a phone only one step shows at a time
  const reach = (i) => {
    if (reduced || i === step) return;
    const el = root.current;
    scrollTo(el.getBoundingClientRect().top + scrollY + (STARTS[i] + 0.08) * (el.offsetHeight - innerHeight));
  };
  const press = (v) => (e) => {
    if (e.pointerType === 'touch') pointer.x = e.clientX;
    lean.current = v;
  };

  return (
    <section ref={root} id="work" className={`run ${live ? 'is-live' : ''} ${reduced ? 'is-still' : ''}`} data-section="One agent" data-tone="page">
      <div className="run__stage">
        <canvas ref={canvas} aria-hidden="true" />
        <header ref={headline} className="run__head wrap">
          <h2><Decrypt text="One AI agent, four places it can fail" /></h2>
          <p>Each of these looks fine in a demo, so I built a tool to press on it.</p>
        </header>
        <div ref={bar} className="run__bar" data-cursor="Lean on it" onPointerEnter={press(0.6)} onPointerDown={press(1.3)} onPointerUp={press(0.6)} onPointerLeave={press(0)} onPointerCancel={press(0)} />
        <ol ref={steps} className="run__steps wrap">
          {run.map((s, i) => (
            <li key={s.slug} className={`${i === step || step === 4 ? 'is-on' : i < step ? 'is-done' : ''} ${i === Math.min(step, 3) ? 'is-now' : ''}`} onPointerEnter={() => { over.current = i; }} onPointerLeave={() => { over.current = -1; }} onFocus={() => reach(i)}>
              <h3>{s.when}</h3>
              <p>{s.fails}</p>
              <p className="run__catch">
                <Link to={`/work/${s.slug}`} className={`run__tool run__tool--${s.slug}`} data-carry={`${s.slug}-title`}>{s.slug}</Link>
                <span>{s.held}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
