import { useEffect, useRef, useState } from 'react';
import { clamp, damp, easeOff, onFrame, pointer, ramp, reduced, scrollTo } from '../lib/motion.js';
import { whenNeeded } from '../lib/ready.js';
import { LINES, run } from '../data/run.js';
import { Link } from '../router.jsx';
import Decrypt from './Decrypt.jsx';
import '../styles/inside.css';

// The press has cracked the name, and the page goes in through the crack: an agent's four failures are painted on the
// walls, each readable from the one place where the camera stops. Lengths are in screens of scrolling.
const STEPS = [
  { note: 'One AI agent, four places it can fail. I built a tool to press on each.' },
  ...run,
  { note: 'Finding that spot is the work I like best.' },
];
const IN = 0.7, HOLD = 0.32, GO = 0.6, OUT = 0.9, N = STEPS.length;
const LENGTH = IN + N * HOLD + (N - 1) * GO + OUT;
const from = (i) => IN + i * (HOLD + GO);
const stepAt = (x) => clamp(Math.floor((x - IN + GO / 2) / (HOLD + GO)), 0, N - 1);
// where the camera is: -1 outside, 0 to N - 1 at the lines, N out through the light
const placeAt = (x) => {
  if (x < IN) return -1 + clamp(x / IN);
  const i = Math.min(N - 1, Math.floor((x - IN) / (HOLD + GO))), y = x - from(i) - HOLD;
  return i + clamp(y / (i < N - 1 ? GO : OUT));
};
const inkAt = (x, i) => ramp(x, from(i) - 0.28, from(i) - 0.12) * (1 - ramp(x, from(i) + HOLD + 0.12, from(i) + HOLD + 0.28));

// the crack: how far it strays from the middle at each height, in percent of the width
const JAG = [[-4, 1.5], [9, -1.2], [19, 1.9], [30, -0.4], [41, 2.3], [52, -1.6], [63, 0.9], [74, -2.1], [86, 1.2], [104, -0.8]];
const MIDDLE = 47;
const edges = (k) => {
  const open = k ** 2.4 * 118, side = (s) => JAG.map(([y, x], i) => [MIDDLE + x * (1 + k * 3) + s * (open * (0.75 + 0.25 * Math.sin(i * 2.4 + s)) + 0.12 * k ** 0.3), y]);
  return [side(-1), side(1)];
};

export default function Inside() {
  const root = useRef(null);
  const canvas = useRef(null);
  const door = useRef(null);
  const rim = useRef(null);
  const [step, setStep] = useState(0);
  const [out, setOut] = useState(false);
  const [live, setLive] = useState(false);
  const [near, setNear] = useState(false);
  const far = () => -root.current.getBoundingClientRect().top / innerHeight;

  // words, notes and the crack itself follow the scroll with or without 3D
  useEffect(() => {
    if (reduced) return undefined;
    let shown = 0, gone = false, was = -1;
    return onFrame(() => {
      const x = far();
      if (x < -0.2 || x > LENGTH + 1.1) return;
      const i = stepAt(x), left = x > from(N - 1) + HOLD + OUT * 0.5;
      if (i !== shown) setStep((shown = i));
      if (left !== gone) setOut((gone = left));
      const k = Math.round(clamp(x / IN) * 400) / 400;
      if (k === was) return;
      was = k;
      const [l, r] = edges(k), points = [...l, ...[...r].reverse()].map(([a, b]) => `${a.toFixed(2)}% ${b}%`);
      door.current.style.clipPath = k >= 1 ? 'none' : k <= 0 ? 'inset(50%)' : `polygon(${points.join(',')})`;
      rim.current.style.opacity = k <= 0 ? 0 : 1 - ramp(k, 0.6, 0.95);
      rim.current.querySelectorAll('polyline').forEach((e, n) => e.setAttribute('points', (n ? r : l).map((p) => p.join(',')).join(' ')));
    });
  }, []);

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '50% 0px' });
    io.observe(root.current);
    // shortcut: phones and reduced motion get the pictures, not the live scene. Lift the width once it has run on a real phone.
    const cancel = reduced || innerWidth < 1000 ? () => {} : whenNeeded(root.current, () =>
      import('../gl/CrackScene.js').then(async ({ CrackScene }) => {
        if (dead) return;
        const el = canvas.current, s = new CrackScene(el, LINES);
        cleanup = () => s.dispose();
        await s.load();
        if (dead) return;
        const size = () => s.resize(el.clientWidth, el.clientHeight);
        size();
        const ro = new ResizeObserver(size);
        ro.observe(el);
        el.addEventListener('webglcontextlost', () => { stop(); setLive(false); });
        const ease = easeOff((q) => { s.q = q; size(); }), look = [0, 0];
        const off = onFrame((t, dt) => {
          const x = far();
          if (x <= 0 || x >= LENGTH + 1) return;
          look[0] = damp(look[0], pointer.seen ? (pointer.x / innerWidth) * 2 - 1 : 0, 4, dt);
          look[1] = damp(look[1], pointer.seen ? 1 - (pointer.y / innerHeight) * 2 : 0, 4, dt);
          s.render({ at: placeAt(x), ink: inkAt(x, stepAt(x)), white: ramp(x, LENGTH - OUT * 0.62, LENGTH - OUT * 0.1), look, t, dt });
          ease(dt);
        });
        const stop = () => { off(); ro.disconnect(); };
        s.render({ at: -1, ink: 0 });
        setLive(true);
        cleanup = () => { stop(); s.dispose(); };
      }).catch(() => { /* no 3D: the pictures stay */ }));
    return () => {
      dead = true;
      io.disconnect();
      cancel();
      cleanup();
    };
  }, []);

  // reaching a step with the keyboard scrolls to it, because only one shows at a time
  const reach = (i) => { if (!reduced && i !== step) scrollTo(root.current.getBoundingClientRect().top + scrollY + (from(i) + HOLD / 2) * innerHeight); };

  return (
    <section ref={root} className={`inside ${live ? 'is-live' : ''} ${out ? 'is-out' : ''} ${reduced ? 'is-still' : ''}`} style={{ '--length': LENGTH, '--in': IN }}>
      {/* what the menu is standing on: the dark glass once the crack is wide, then the light at the end */}
      <i className="inside__dark" data-section="Inside the crack" data-tone="dark" />
      <i className="inside__light" data-section="Inside the crack" data-tone="light" />
      <div className="inside__stage">
        <div ref={door} className="inside__door">
          <canvas ref={canvas} aria-hidden="true" />
          <ol className="inside__steps">
            {STEPS.map((s, i) => (
              <li key={LINES[i]} className={i === step ? 'is-on' : ''} onFocus={() => reach(i)}>
                {near && !live && <picture><source media="(max-width: 999px)" srcSet={`/film/inside-tall-${i}.webp`} /><img src={`/film/inside-${i}.webp`} alt="" /></picture>}
                <h3 className="sr-only">{LINES[i]}</h3>
                <p className="inside__note">
                  {s.slug ? <><b>{s.when}.</b> <Link to={`/work/${s.slug}`} data-carry={`${s.slug}-title`}>{s.slug}</Link> {s.held}</> : s.note}
                </p>
              </li>
            ))}
          </ol>
          <button type="button" className="inside__skip" onClick={() => scrollTo(document.querySelector('.worlds'))}>Skip to the projects</button>
          <h2 className="inside__out"><Decrypt text="Then I show you what held." run={reduced ? undefined : out} /></h2>
        </div>
        <svg ref={rim} className="inside__rim" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline /><polyline /></svg>
      </div>
    </section>
  );
}
