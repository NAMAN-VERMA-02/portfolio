import { useEffect, useRef, useState } from 'react';
import { Link } from '../router.jsx';
import { clamp, onFrame, reduced } from '../lib/motion.js';
import { paint } from '../worlds/Worlds.jsx';
import Decrypt from './Decrypt.jsx';
import '../styles/bands.css';

// Projects as slabs under one load. The space never changes: the slab that opens squeezes all the others.
// Scrolling opens them one by one, and the pointer or the keyboard opens the one it is on.
export default function Bands({ items, as = 'h3' }) {
  const box = useRef(null);
  const over = useRef(-1); // pointed at; the next real scroll takes over again
  const [open, setOpen] = useState(0);

  useEffect(() => {
    let shown = 0, from = 0;
    return onFrame(() => {
      const r = box.current.getBoundingClientRect(), H = innerHeight;
      if (r.top > H || r.bottom < 0) return;
      if (over.current >= 0 && Math.abs(r.top - from) > H * 0.12) over.current = -1;
      if (over.current < 0) from = r.top;
      // the first opens as the stack arrives, the last before it leaves
      const span = r.height - H * 0.75, k = clamp(span > H * 0.3 ? (H * 0.3 - r.top) / span : (H * 0.62 - r.top) / (H * 0.6));
      const now = over.current >= 0 ? over.current : Math.min(items.length - 1, Math.floor(k * items.length));
      if (now !== shown) setOpen((shown = now));
    });
  }, [items]);

  const look = (i) => { over.current = i; };
  return (
    <ul ref={box} className={`bands ${reduced ? 'is-still' : ''}`} style={{ '--n': items.length }}>
      {items.map((p, i) => (
        <li key={p.slug} className={`band world--${p.slug} ${i === open ? 'is-open' : i > open ? 'is-below' : ''}`} style={{ ...paint(p), '--i': i }} data-tone={p.tone} onPointerEnter={(e) => { if (e.pointerType === 'mouse') look(i); }} onFocus={() => look(i)}>
          <Link to={`/work/${p.slug}`} className="band__link" aria-label={`${p.title}: ${p.line}`} />
          <Decrypt as={as} className="band__name" text={p.title} data-carry={`${p.slug}-title`} />
          <p className="band__kind">{p.kind}</p>
          <div className="band__more">
            <p>{p.line}</p>
            <div className="row">
              <span className="wbtn wbtn--fill">How I built it</span>
              {p.live && <a className="wbtn" href={p.live} target="_blank" rel="noreferrer" tabIndex={i === open ? undefined : -1}>Open it live</a>}
            </div>
          </div>
          <img src={p.image} alt="" loading="lazy" data-carry={i === open ? `${p.slug}-demo` : undefined} />
        </li>
      ))}
    </ul>
  );
}
