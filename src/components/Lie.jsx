import { useEffect, useRef, useState } from 'react';
import { Link } from '../router.jsx';
import Decrypt from './Decrypt.jsx';
import { clamp, damp, finePointer, onFrame, pointer, reduced, scrollTo } from '../lib/motion.js';

const OPEN = 0.4; // how far through the section the page gives the truth away by itself
// a claim that needs two runs compared: when scrolling shows yesterday's, and how long each stays when the visitor asks for it
const thenAt = (p) => (p > 0.14 && p < 0.27) || (p > 0.4 && p < 0.53), LATER = 0.66;
const repo = (slug) => `https://github.com/NAMAN-VERMA-02/${slug}`;

// [struck out] and {marked}
const Proof = ({ text }) => (
  <p className="lie__proof">
    {text.split(/(\[[^\]]+\]|\{[^}]+\})/).map((t, i) => (t[0] === '[' ? <del key={i}>{t.slice(1, -1)}</del> : t[0] === '{' ? <mark key={i}>{t.slice(1, -1)}</mark> : t))}
  </p>
);

// One screen with two pages on top of each other: what the agent wrote, in black and white, and the truth, in colour.
// The lens is a hole in the first. A click, a tap, the button or simply scrolling on opens the hole to the whole screen.
// A lie with a `before` is different: the lens shows nothing, and it is caught by switching between two runs. `said` is today's
// picture then and `then` yesterday's. `face` marks the screens with my photo.
export default function Lie({ lie, no, of, found, onFind, face, said, then, truth, children }) {
  const root = useRef(null), pin = useRef(null), under = useRef(null), rim = useRef(null), told = useRef(null);
  const [past, setPast] = useState(false); // yesterday's run is showing
  const run = useRef([]); // the comparison under way, as timers
  const live = useRef({});
  live.current = { found, onFind };
  const compare = !!lie.before;

  useEffect(() => {
    if (reduced) return undefined;
    const s = { x: 0, y: 0, r: 0, px: 0, py: 0, was: '', drift: '', past: false };
    return onFrame((t, dt) => {
      const box = root.current.getBoundingClientRect(), H = pin.current.clientHeight, W = pin.current.clientWidth;
      if (box.top > H || box.bottom < 0) return;
      root.current.toggleAttribute('data-here', box.top <= 1);
      const p = clamp(-box.top / Math.max(1, box.height - H)), top = pin.current.getBoundingClientRect().top;
      const { found: open, onFind: find } = live.current;
      if (!open && p > (compare ? LATER : OPEN)) find(lie.id, run.current.length ? 'you' : 'page');
      if (compare && !open && !run.current.length && thenAt(p) !== s.past) setPast((s.past = !s.past));
      const here = top < H * 0.3; // the claim comes first, then the glass
      const lens = Math.min(176, Math.max(82, Math.min(W, H) * 0.19)), mouse = finePointer && pointer.seen;

      // the picture leans a little away from the pointer and comes closer as you scroll
      s.px = damp(s.px, mouse ? pointer.x / W - 0.5 : 0, 4, dt);
      s.py = damp(s.py, mouse ? pointer.y / H - 0.5 : 0, 4, dt);
      const drift = `${(s.px * -18).toFixed(1)}px ${(s.py * -12).toFixed(1)}px ${(1.03 + p * 0.05).toFixed(4)}`;
      if (drift !== s.drift) {
        s.drift = drift;
        const [x, y, k] = drift.split(' ');
        pin.current.querySelectorAll('.shot, .lie__face').forEach((el) => { el.style.transform = `translate3d(${x}, ${y}, 0) scale(${k})`; });
      }

      if (!open) {
        const over = mouse && here && pointer.y > Math.max(top, 64) && pointer.y < top + H;
        // without a mouse the lens slides over the words by itself, further with every bit of scroll
        const gx = mouse ? pointer.x : W * (0.24 + 0.5 * clamp(p / OPEN)) + Math.sin(t * 0.9) * 14;
        const gy = mouse ? pointer.y - top : H * (face ? 0.56 : W / H < 0.8 ? 0.55 : 0.42) + Math.cos(t * 0.7) * 10;
        if (s.r < 2) { s.x = gx; s.y = gy; }
        s.x = damp(s.x, gx, mouse ? 20 : 6, dt);
        s.y = damp(s.y, gy, mouse ? 20 : 6, dt);
        s.r = damp(s.r, over || (!mouse && here && t > 2) ? lens : 0, 9, dt);
      } else s.r = damp(s.r, Math.hypot(Math.max(s.x, W - s.x), Math.max(s.y, H - s.y)) + 40, 4.4, dt);
      const key = `${s.x.toFixed(1)} ${s.y.toFixed(1)} ${s.r.toFixed(1)}`;
      if (key === s.was) return;
      s.was = key;
      under.current.style.clipPath = `circle(${(compare && !open ? 0 : s.r).toFixed(1)}px at ${s.x.toFixed(1)}px ${s.y.toFixed(1)}px)`;
      rim.current.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) scale(${(s.r / 100).toFixed(3)})`;
      rim.current.style.opacity = open ? clamp(1.7 - s.r / lens / 2) : clamp(s.r / 30);
    });
  }, [lie.id, face, compare]);
  useEffect(() => () => run.current.forEach(clearTimeout), []);

  const check = (e) => {
    if (found) return;
    const keys = e.type === 'click' && e.detail === 0;
    const open = () => { onFind(lie.id, 'you'); if (keys) setTimeout(() => told.current?.focus({ preventScroll: true })); };
    if (!compare) { open(); return; }
    if (run.current.length) return;
    // yesterday, today, yesterday, today: at the third look the step that comes and goes is hard to miss
    const beats = reduced ? [[0, true], [1800, false]] : [[0, true], [950, false], [1700, true], [2450, false]];
    run.current = [...beats.map(([ms, on]) => setTimeout(() => setPast(on), ms)), setTimeout(open, beats.at(-1)[0] + 700)];
  };
  // by keyboard: the browser scrolls the button into view so far down that the page would give the truth away
  const settle = (e) => { if (e.target.matches(':focus-visible')) scrollTo(root.current, true); };
  return (
    <section ref={root} id={lie.id} className={`lie ${face ? 'lie--face' : 'lie--shot'} ${compare ? 'lie--two' : ''} ${past ? 'is-past' : ''} ${found ? 'is-found' : ''} ${reduced ? 'is-still' : ''}`} style={{ '--ground': lie.ground }} data-section={lie.name} data-tone={found ? 'dark' : 'light'}>
      <div ref={pin} className="lie__pin" onClick={check} data-cursor={found ? undefined : 'lens'}>
        <div className="lie__side lie__said" inert={found ? '' : undefined}>
          {said}
          {then}
          <div className="lie__words">
            <p className="lie__no">{lie.asks || `The agent says, ${no} of ${of}`}</p>
            <h2 className="lie__claim"><Decrypt text={lie.said.join('\n')} hi={null} /></h2>
            {lie.claim && (compare ? (
              <div className="lie__runs" aria-live="polite"><b>{past ? 'Yesterday’s recording' : 'Today’s run'}</b><Proof text={past ? lie.before : lie.claim} /></div>
            ) : <Proof text={lie.claim} />)}
          </div>
        </div>
        <div ref={under} className="lie__side lie__true" inert={found ? undefined : ''}>
          {truth}
          <div ref={told} className="lie__words" tabIndex={-1}>
            <p className="lie__no">{lie.answers || 'Caught by'}</p>
            {!face && <p className="lie__tool"><Decrypt text={lie.slug} run={!!found} /></p>}
            <p className="lie__claim"><Decrypt text={lie.truth.join('\n')} hi={lie.hindi} run={!!found} /></p>
            {lie.proof && <Proof text={lie.proof} />}
            {!face && (
              <div className="lie__why">
                <p>{lie.why}</p>
                <p className="lie__but">{lie.but}</p>
                <p className="row"><Link className="lie__btn" to={`/work/${lie.slug}`}>How it works</Link><a className="lie__link" href={repo(lie.slug)} target="_blank" rel="noreferrer">Code</a></p>
              </div>
            )}
          </div>
        </div>
        <i ref={rim} className="lens" aria-hidden="true" />
        {children}
        {!face && !found && (
          <div className="lie__check">
            {lie.hint && <p>{lie.hint}</p>}
            <button type="button" className="lie__btn" onFocus={settle}>{compare ? 'Compare with yesterday' : 'Check this'}</button>
          </div>
        )}
      </div>
    </section>
  );
}
