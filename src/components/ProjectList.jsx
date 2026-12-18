import { useEffect, useRef, useState } from 'react';
import { Link } from '../router.jsx';
import { clamp, damp, finePointer, onFrame, pointer, reduced } from '../lib/motion.js';
import { paint } from '../worlds/Worlds.jsx';
import Decrypt from './Decrypt.jsx';

// Rows that light up in their own project's colours; the screenshot trails the cursor.
export default function ProjectList({ items }) {
  const peek = useRef(null);
  const [on, setOn] = useState(null);

  useEffect(() => {
    if (!finePointer) return undefined;
    const p = { x: pointer.x, y: pointer.y, r: 0 };
    return onFrame((_, dt) => {
      if (!peek.current?.classList.contains('is-on')) { p.x = pointer.x; p.y = pointer.y; return; }
      const ox = p.x;
      p.x = damp(p.x, pointer.x, reduced ? 60 : 8, dt);
      p.y = damp(p.y, pointer.y, reduced ? 60 : 8, dt);
      p.r = damp(p.r, reduced ? 0 : clamp((p.x - ox) * 0.5, -9, 9), 8, dt);
      const left = pointer.x > innerWidth * 0.55;
      peek.current.style.transform = `translate(${p.x + (left ? -28 : 28)}px, ${p.y}px) translate(${left ? '-100%' : '0'}, -50%) rotate(${p.r}deg)`;
    });
  }, []);

  return (
    <div className="plist" onPointerLeave={() => setOn(null)}>
      <ul>
        {items.map((p) => (
          <li key={p.slug} style={paint(p)} onPointerEnter={() => setOn(p)}>
            <Link to={`/work/${p.slug}`}>
              <Decrypt as="h3" text={p.title} />
              <p>{p.line}</p>
              <span>{p.kind}</span>
            </Link>
          </li>
        ))}
      </ul>
      {finePointer && (
        <div ref={peek} className={`plist__peek ${on?.image ? 'is-on' : ''}`} aria-hidden="true">
          {items.filter((p) => p.image).map((p) => <img key={p.slug} src={p.image} alt="" loading="lazy" className={on === p ? 'is-on' : ''} />)}
        </div>
      )}
    </div>
  );
}
