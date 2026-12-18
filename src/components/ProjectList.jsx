import { useEffect, useRef, useState } from 'react';
import { Link } from '../router.jsx';
import { clamp, damp, finePointer, onFrame, pointer, reduced, view } from '../lib/motion.js';
import { paint } from '../worlds/Worlds.jsx';
import Decrypt from './Decrypt.jsx';

const GAP = 14, LIFT = 26; // LIFT is larger: rows move up a little when the one above them closes

// Rows that light up in their own project's colours. The screenshot stands over the last column, above the row
// (below it when there's no room), so the row you point at always stays readable.
export default function ProjectList({ items, as = 'h3' }) {
  const peek = useRef(null);
  const row = useRef({ x: 0, top: 0, bottom: 0, h: 0 });
  const [on, setOn] = useState(null);

  useEffect(() => {
    if (!finePointer) return undefined;
    const p = { x: 0, y: 0, r: 0, live: false };
    return onFrame((_, dt) => {
      const el = peek.current, r = row.current;
      if (!el?.classList.contains('is-on')) { p.live = false; return; }
      const above = r.top - view.y - r.h - LIFT;
      const y = above > 76 ? above : r.bottom - view.y + GAP;
      const x = r.x + (reduced ? 0 : clamp(pointer.x / innerWidth - 0.5, -0.5, 0.5) * 16);
      const was = p.y, rate = !p.live || reduced ? 999 : 10;
      p.live = true;
      p.x = damp(p.x, x, rate, dt);
      p.y = damp(p.y, y, rate, dt);
      p.r = damp(p.r, reduced || rate === 999 ? 0 : clamp((p.y - was) * 0.4, -5, 5), 8, dt);
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.r.toFixed(2)}deg)`;
    });
  }, []);

  const enter = (p, li) => {
    setOn(p);
    if (!peek.current) return;
    const box = li.getBoundingClientRect(), last = li.querySelector('a > span:last-child').getBoundingClientRect();
    peek.current.style.width = `${last.width}px`;
    row.current = { x: last.left, top: box.top + scrollY, bottom: box.bottom + scrollY + 22, h: last.width * 0.625 }; // 22: the row opens a little
  };

  return (
    <div className="plist" onPointerLeave={() => setOn(null)}>
      <ul>
        {items.map((p) => (
          <li key={p.slug} style={paint(p)} onPointerEnter={(e) => enter(p, e.currentTarget)}>
            <Link to={`/work/${p.slug}`}>
              <Decrypt as={as} className="plist__name" text={p.title} data-carry={`${p.slug}-title`} />
              <p>{p.line}</p>
              <span>{p.kind}</span>
            </Link>
          </li>
        ))}
      </ul>
      {finePointer && (
        <div ref={peek} className={`plist__peek ${on?.image ? 'is-on' : ''}`} data-carry={on?.image ? `${on.slug}-demo` : undefined} aria-hidden="true">
          {items.filter((p) => p.image).map((p) => <img key={p.slug} src={p.image} alt="" loading="lazy" className={on === p ? 'is-on' : ''} />)}
        </div>
      )}
    </div>
  );
}
