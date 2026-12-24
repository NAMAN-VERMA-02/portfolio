import { useEffect, useRef, useState } from 'react';
import { clamp, damp, easeOff, finePointer, onFrame, pointer, ramp, reduced, scrollTo, view } from '../lib/motion.js';
import { patiently, whenNeeded } from '../lib/ready.js';
import { LINES, NOTES, run } from '../data/run.js';
import { CAUGHT, GO, HOLD, IN, LENGTH, N, SHOWN, direct, from, stepAt } from '../gl/crackFilm.js';
import { cover, film } from '../gl/film.js';
import { shatter } from '../gl/shatter.js';
import { makeSound } from '../lib/sound.js';
import { Link } from '../router.jsx';
import Decrypt from './Decrypt.jsx';
import '../styles/inside.css';

// The press has cracked the name, and the page goes in through the crack. It plays like a film: at each stop a failure
// happens by itself, the visitor hits the glass, and the tool built for that failure puts it right.
const FRAMES = 128; // pictures of the whole film, for browsers without 3D: tools/film.mjs
const PLAY = 0.5; // screens per second when it plays by itself
const FIRST = 0, LAST = N - 1;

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
  const picture = useRef(null);
  const glass = useRef(null);
  const torch = useRef(null);
  const door = useRef(null);
  const rim = useRef(null);
  const live3d = useRef(null);
  const sound = useRef(null);
  const at = useRef({ x: 0, X: 0, lead: 0, anchor: 0, struck: false, hold: 0, holding: false, since: 0, tempo: 1, shake: 0, wait: 0 });
  const strike = useRef(() => {});
  const auto = useRef(false);
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState(''); // '' something is about to happen, 'shown' it has, 'caught' the tool has it
  const [out, setOut] = useState(false);
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loud, setLoud] = useState(false);
  const [taught, setTaught] = useState(false); // they have hit the glass once, so the cursor can stop saying how
  const far = () => -root.current.getBoundingClientRect().top / innerHeight;
  const goTo = (x, now) => scrollTo(view.y + (x - far()) * innerHeight, now);
  const play = (on) => { auto.current = on; at.current.wait = 0; setPlaying(on); };

  // the playhead: the scroll, plus what has happened by itself or because the visitor struck
  useEffect(() => {
    if (reduced) return undefined;
    const s = at.current, bits = shatter(glass.current);
    const shown = { step: 0, stage: '', out: false, open: false, k: -1 };
    const tell = (name, value, set) => { if (shown[name] !== value) set((shown[name] = value)); };

    strike.current = (cx, cy, power) => {
      const box = glass.current.getBoundingClientRect();
      bits.hit(cx - box.left, cy - box.top, power);
      live3d.current?.strike(((cx - box.left) / box.width) * 2 - 1, 1 - ((cy - box.top) / box.height) * 2, power);
      sound.current?.hit(power);
      s.shake = power;
      const i = stepAt(s.X);
      if (i > FIRST && s.X >= from(i) && s.X < from(i) + CAUGHT) s.struck = true;
    };

    const off = onFrame((t, dt) => {
      const x = far();
      if (x < -0.2 || x > LENGTH + 1.1) { if (auto.current && x > LENGTH) play(false); return; }
      const i = stepAt(s.X), start = from(i), end = i < LAST ? from(i + 1) : LENGTH;

      // the lead over the scroll melts away on the way to the next stop, so scrolling on always moves the film
      const lead = s.lead * (x < s.anchor ? ramp(x, from(stepAt(s.anchor)) - 0.25, from(stepAt(s.anchor)) - 0.05) : 1 - clamp((x - s.anchor) / Math.max(0.01, (stepAt(s.anchor) < LAST ? from(stepAt(s.anchor) + 1) : LENGTH) - s.anchor)));
      let X = x + lead;
      if (X < start - 0.1 || X > start + HOLD) s.struck = false;
      const pace = X >= start && X < start + SHOWN && i > FIRST && i < LAST ? SHOWN / 2.3 : s.struck && X < start + HOLD ? (HOLD - SHOWN) / 1.5 : 0;
      if (pace) {
        const stop = s.struck ? start + HOLD : start + SHOWN;
        if (X < stop) { X = Math.min(stop, X + pace * dt * s.tempo); s.lead = X - x; s.anchor = x; }
      }
      if (x > end) s.lead = 0;
      s.x = x;
      s.X = X;

      // pressing: time slows down and the frame leans in; let go, or wait too long, and the glass takes the blow
      if (s.holding && t - s.since > 1.5) release();
      s.hold = damp(s.hold, s.holding ? 1 : 0, s.holding ? 2.4 : 9, dt);
      s.tempo = damp(s.tempo, s.holding ? 0.2 : 1, 7, dt);
      s.shake = damp(s.shake, 0, 6, dt);
      bits.draw(dt * s.tempo);
      door.current.style.setProperty('--hold', s.hold.toFixed(2));
      if (!live3d.current) picture.current.style.transform = s.shake > 0.02 || s.hold > 0.02 ? `translate(${(Math.sin(t * 71) * s.shake * 12).toFixed(1)}px, ${(Math.cos(t * 83) * s.shake * 9).toFixed(1)}px) scale(${1 + s.hold * 0.05 + s.shake * 0.02})` : '';

      const now = direct(X), y = X - from(now.i);
      sound.current?.follow(Math.max(now.gap, now.flood, now.spike, now.slip * 4) * 0.9, live3d.current?.stride ?? X * 26, live3d.current?.swing ?? (pace ? 0 : 0.5));
      tell('step', now.i, setStep);
      tell('stage', now.i === FIRST ? '' : y > CAUGHT ? 'caught' : now.i === LAST ? 'shown' : y > SHOWN * 0.7 ? 'shown' : '', (v) => { setStage(v); if (v === 'caught' && now.i < LAST) sound.current?.caught(); });
      tell('out', X > LENGTH - 0.42, setOut);

      // playing by itself: stop, let it happen, strike, leave time to read, go on
      if (auto.current) {
        const resting = X >= from(now.i) && y < HOLD * 0.99 && now.i > FIRST;
        s.wait += dt;
        if (resting && !s.struck) {
          if (y >= SHOWN * 0.98 || now.i === LAST) {
            if (s.wait > 1.1) { const box = glass.current.getBoundingClientRect(); strike.current(box.left + box.width * (0.56 + 0.2 * Math.sin(t * 9)), box.top + box.height * (0.45 + 0.15 * Math.cos(t * 7)), 1.2); s.wait = 0; }
          } else s.wait = 0;
        } else if (resting) s.wait = 0;
        else if (s.wait > (y >= 0 && y <= HOLD + 0.02 && now.i > FIRST ? 2.2 : 0)) scrollTo(view.y + PLAY * dt * innerHeight, true);
      }

      const k = Math.round(clamp(x / (IN * 0.8)) * 400) / 400;
      if (k === shown.k) return;
      shown.k = k;
      const [l, r] = edges(k), points = [...l, ...[...r].reverse()].map(([a, b]) => `${a.toFixed(2)}% ${b}%`);
      door.current.style.clipPath = k >= 1 ? 'none' : k <= 0 ? 'inset(50%)' : `polygon(${points.join(',')})`;
      rim.current.style.opacity = k <= 0 ? 0 : 1 - ramp(k, 0.6, 0.95);
      rim.current.querySelectorAll('polyline').forEach((e, n) => e.setAttribute('points', (n ? r : l).map((p) => p.join(',')).join(' ')));
      tell('open', k >= 1, setOpen);
    });
    const release = (e) => {
      if (!s.holding) return;
      s.holding = false;
      if (e?.type !== 'pointercancel') strike.current(s.cx, s.cy, clamp(0.6 + (performance.now() / 1000 - s.pressed) * 0.75, 0.6, 1.7));
    };
    const stopPlaying = (e) => { if (auto.current && !e.target.closest?.('.inside__bar')) play(false); };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    ['wheel', 'touchstart', 'keydown'].forEach((n) => addEventListener(n, stopPlaying, { passive: true }));
    return () => {
      off();
      removeEventListener('pointerup', release);
      removeEventListener('pointercancel', release);
      ['wheel', 'touchstart', 'keydown'].forEach((n) => removeEventListener(n, stopPlaying));
      sound.current?.stop();
      sound.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the live scene
  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '50% 0px' });
    io.observe(root.current);
    // shortcut: touch screens get the film, not the live scene. Lift this once it has run on a real phone.
    const cancel = reduced || !finePointer ? () => {} : whenNeeded(root.current, () =>
      import('../gl/CrackScene.js').then(async ({ CrackScene }) => {
        if (dead) return;
        const el = canvas.current, s = await patiently(() => new CrackScene(el, LINES, NOTES));
        cleanup = () => s.dispose();
        await s.load();
        if (dead) return;
        const size = () => s.resize(el.clientWidth, el.clientHeight);
        size();
        const ro = new ResizeObserver(size);
        ro.observe(el);
        const ease = easeOff((q) => { s.q = q; size(); }, 0.66), look = [0, 0], a = at.current;
        let clock = 0;
        const off = onFrame((t, dt) => {
          if (a.x <= 0 || a.x >= LENGTH + 1) return;
          const box = el.getBoundingClientRect(), slow = dt * a.tempo;
          clock += slow;
          // without a mouse the light wanders by itself
          look[0] = damp(look[0], pointer.seen ? clamp(((pointer.x - box.left) / box.width) * 2 - 1, -1, 1) : Math.sin(t * 0.5) * 0.6, 7, dt);
          look[1] = damp(look[1], pointer.seen ? clamp(1 - ((pointer.y - box.top) / box.height) * 2, -1, 1) : Math.sin(t * 0.37) * 0.4 - 0.2, 7, dt);
          s.render({ ...direct(a.X), look, hold: a.hold, t: clock, dt: slow });
          ease(dt);
        });
        const stop = () => { off(); ro.disconnect(); live3d.current = null; };
        el.addEventListener('webglcontextlost', () => { stop(); setLive(false); });
        s.render({ at: -1 });
        live3d.current = s;
        setLive(true);
        cleanup = () => { stop(); s.dispose(); };
      }).catch(() => { /* no 3D: the film plays instead */ }));
    return () => {
      dead = true;
      io.disconnect();
      cancel();
      cleanup();
    };
  }, []);

  // the same film as pictures
  useEffect(() => {
    if (live || !near || reduced) return undefined;
    const el = picture.current, draw = film(el, el.clientWidth > el.clientHeight ? 'inside' : 'inside-tall', FRAMES, cover);
    return onFrame(() => {
      if (at.current.x <= 0 || at.current.x >= LENGTH + 1) return;
      draw(clamp(at.current.X / LENGTH));
      if (!torch.current) return;
      torch.current.style.opacity = pointer.seen ? 1 : 0;
      torch.current.style.transform = `translate(${pointer.x}px, ${pointer.y - el.parentElement.getBoundingClientRect().top}px)`;
    });
  }, [live, near]);

  const press = (e) => {
    if (e.button > 0) return;
    setTaught(true);
    Object.assign(at.current, { holding: true, since: performance.now() / 1000, pressed: performance.now() / 1000, cx: e.clientX, cy: e.clientY });
  };
  const hit = () => { const b = glass.current.getBoundingClientRect(); strike.current(b.left + b.width * 0.6, b.top + b.height * 0.45, 1.3); };
  // reaching a step with the keyboard scrolls to it, because only one shows at a time
  const reach = (i) => { if (!reduced && i !== step) goTo(from(i) + 0.02); };

  const word = (r, i) => (
    <>
      <p className="inside__when"><b>{i} of 4</b> {r.when}</p>
      <p className="inside__say">{r.fails}</p>
      <p className="inside__say inside__say--caught"><Link to={`/work/${r.slug}`} data-carry={`${r.slug}-title`} onFocus={() => reach(i)}>{r.slug}</Link> {r.held}</p>
    </>
  );
  const talk = [
    <p className="inside__say" key="0">I let an AI agent work, and four things broke. Come and see. {!reduced && (finePointer ? 'Your mouse is a torch.' : 'When one happens, tap the glass.')}</p>,
    ...run.map((r, i) => <div key={r.slug}>{word(r, i + 1)}</div>),
    <p className="inside__say" key="5">Finding that one spot is the work I like best.</p>,
  ];

  return (
    <section ref={root} className={`inside ${live ? 'is-live' : ''} ${open ? 'is-open' : ''} ${out ? 'is-out' : ''} ${reduced ? 'is-still' : ''}`} style={{ '--length': LENGTH, '--in': IN }}>
      {/* what the menu is standing on: the dark glass once the crack is wide, then the light at the end */}
      <i className="inside__dark" data-section="Inside the crack" data-tone="dark" />
      <i className="inside__light" data-section="Inside the crack" data-tone="light" />
      <div className="inside__stage">
        <div ref={door} className="inside__door">
          <div className="inside__frame" data-cursor={taught ? 'none' : 'Press and hold'} onPointerDown={press} onContextMenu={(e) => { if (at.current.hold > 0.1) e.preventDefault(); }}>
            {reduced
              ? LINES.map((l, i) => <figure key={l}><img src={`/film/inside-${String(Math.round(((from(i) + (i ? SHOWN : 0.1)) / LENGTH) * (FRAMES - 1))).padStart(2, '0')}.webp`} alt={l} loading="lazy" /><figcaption>{talk[i]}</figcaption></figure>)
              : <><canvas ref={picture} className="inside__film" aria-hidden="true" />{finePointer && !live && <i ref={torch} className="inside__torch" />}<canvas ref={canvas} className="inside__live" aria-hidden="true" /><canvas ref={glass} className="inside__glass" aria-hidden="true" /></>}
          </div>
          {!reduced && (
            <div className="inside__bar">
              <div className="inside__buttons">
                <button type="button" aria-pressed={playing} onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play the film'}</button>
                <button type="button" aria-pressed={loud} onClick={() => { if (sound.current) { sound.current.stop(); sound.current = null; } else sound.current = makeSound(); setLoud(!!sound.current); }}>{loud ? 'Sound on' : 'Sound off'}</button>
              </div>
              <ol className="inside__talk">
                {talk.map((t, i) => <li key={LINES[i]} className={i === step ? `is-on ${stage && `is-${stage}`}` : ''}><h3 className="sr-only">{LINES[i]}</h3>{t}</li>)}
              </ol>
              <div className="inside__buttons inside__buttons--end">
                <button type="button" className={`inside__hit ${stage === 'shown' && !playing ? 'is-on' : ''}`} tabIndex={stage === 'shown' ? undefined : -1} onClick={hit}>Hit the glass</button>
                <button type="button" onClick={() => { play(false); scrollTo(document.querySelector('.worlds')); }}>Skip</button>
              </div>
            </div>
          )}
          <h2 className="inside__out"><Decrypt text="Then I show you what held." run={reduced ? undefined : out} /></h2>
        </div>
        <svg ref={rim} className="inside__rim" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline /><polyline /></svg>
      </div>
    </section>
  );
}
