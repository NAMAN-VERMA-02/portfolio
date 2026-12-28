import { useEffect, useRef } from 'react';
import { Link } from '../router.jsx';
import { clamp, damp, finePointer, onFrame, pointer, reduced } from '../lib/motion.js';

const OPEN = 0.5; // how far through the section the page gives the truth away by itself
const repo = (slug) => `https://github.com/NAMAN-VERMA-02/${slug}`;

// [struck out] and {marked}
const Proof = ({ text }) => (
  <p className="lie__proof">
    {text.split(/(\[[^\]]+\]|\{[^}]+\})/).map((t, i) => (t[0] === '[' ? <del key={i}>{t.slice(1, -1)}</del> : t[0] === '{' ? <mark key={i}>{t.slice(1, -1)}</mark> : t))}
  </p>
);

const Lines = ({ of }) => of.map((l) => {
  const [a, b] = l.split('|');
  return <span key={l}>{a}{b && <br className="lie__break" />}{b} </span>;
});

// One screen with two pages on top of each other: what the agent wrote, in black and white, and the truth, in colour.
// The lens is a hole in the first. A click, a tap, the button or simply scrolling on opens the hole to the whole screen.
export default function Lie({ lie, no, of, found, onFind, first, said, truth, children }) {
  const root = useRef(null), pin = useRef(null), under = useRef(null), rim = useRef(null), told = useRef(null);
  const live = useRef({});
  live.current = { found, onFind };

  useEffect(() => {
    if (reduced) return undefined;
    const s = { x: 0, y: 0, r: 0, px: 0, py: 0, was: '', drift: '' };
    return onFrame((t, dt) => {
      const box = root.current.getBoundingClientRect(), H = pin.current.clientHeight, W = pin.current.clientWidth;
      if (box.top > H || box.bottom < 0) return;
      const p = clamp(-box.top / Math.max(1, box.height - H)), top = pin.current.getBoundingClientRect().top;
      const { found: open, onFind: find } = live.current;
      if (!open && p > OPEN) find(lie.id, 'page');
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
        const over = mouse && pointer.y > Math.max(top, 64) && pointer.y < top + H;
        // without a mouse the lens slides over the words by itself, further with every bit of scroll
        const gx = mouse ? pointer.x : W * (0.24 + 0.5 * clamp(p / OPEN)) + Math.sin(t * 0.9) * 14;
        const gy = mouse ? pointer.y - top : H * (first ? 0.56 : W / H < 0.8 ? 0.55 : 0.42) + Math.cos(t * 0.7) * 10;
        if (s.r < 2) { s.x = gx; s.y = gy; }
        s.x = damp(s.x, gx, mouse ? 20 : 6, dt);
        s.y = damp(s.y, gy, mouse ? 20 : 6, dt);
        s.r = damp(s.r, over || !mouse ? lens : 0, 9, dt);
      } else s.r = damp(s.r, Math.hypot(Math.max(s.x, W - s.x), Math.max(s.y, H - s.y)) + 40, 4.4, dt);
      const key = `${s.x.toFixed(1)} ${s.y.toFixed(1)} ${s.r.toFixed(1)}`;
      if (key === s.was) return;
      s.was = key;
      under.current.style.clipPath = `circle(${s.r.toFixed(1)}px at ${s.x.toFixed(1)}px ${s.y.toFixed(1)}px)`;
      rim.current.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) scale(${(s.r / 100).toFixed(3)})`;
      rim.current.style.opacity = open ? clamp(1.7 - s.r / lens / 2) : clamp(s.r / 30);
    });
  }, [lie.id, first]);

  const check = (e) => {
    if (found) return;
    onFind(lie.id, 'you');
    if (e.type === 'click' && e.detail === 0) setTimeout(() => told.current?.focus({ preventScroll: true })); // from the keyboard
  };
  return (
    <section ref={root} id={lie.id} className={`lie ${first ? 'lie--first' : 'lie--shot'} ${found ? 'is-found' : ''} ${reduced ? 'is-still' : ''}`} style={{ '--ground': lie.ground }} data-section={lie.name} data-tone={found ? 'dark' : 'light'}>
      <div ref={pin} className="lie__pin" onClick={check} data-cursor={found ? undefined : 'lens'}>
        <div className="lie__side lie__said" inert={found ? '' : undefined}>
          {said}
          <div className="lie__words">
            <p className="lie__no">{first ? 'What an AI agent would tell you about me:' : `The agent says, ${no} of ${of}`}</p>
            <h2 className="lie__claim"><Lines of={lie.said} /></h2>
            {lie.claim && <Proof text={lie.claim} />}
          </div>
        </div>
        <div ref={under} className="lie__side lie__true" inert={found ? undefined : ''}>
          {truth}
          <div ref={told} className="lie__words" tabIndex={-1}>
            <p className="lie__no">{first ? 'Not true.' : `Caught by ${lie.slug}`}</p>
            <p className="lie__claim"><Lines of={lie.truth} /></p>
            {lie.proof && <Proof text={lie.proof} />}
            {!first && (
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
        {!first && !found && <button type="button" className="lie__btn lie__check">Check this</button>}
      </div>
    </section>
  );
}
