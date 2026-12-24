import { useEffect, useRef, useState } from 'react';
import { damp, onFrame, reduced, view } from '../lib/motion.js';
import { covered } from '../lib/sections.js';
import { useSeen } from './useSeen.js';

// Real findings from the project's README example. `code` is split round the part that isn't true.
const lines = [
  { n: 4, code: ['from ', 'shop.mailer', ' import send_welcome'], id: 'WC101', bad: 'shop.mailer is not a module in this project.', fix: 'Write it or drop the import.' },
  { n: 12, code: ['if ', 'os.getenv("PYTEST_CURRENT_TEST")', ': return True'], id: 'WC404', bad: 'It checks whether it runs under a test.', fix: 'Make the real path pass.' },
  { n: 14, code: ['user = self.repo.', 'find_by_email', '(email)'], id: 'WC105', bad: 'UserRepository has no such member.', fix: 'Did you mean get_by_email? shop/repo.py:11' },
  { n: 17, code: ['self.repo.save(user, ', 'force=True', ')'], id: 'WC201', bad: 'save has no parameter force.', fix: 'save(user, *, overwrite=...) shop/repo.py:15' },
  { n: 21, code: ['def apply_referral(self, code): ', 'pass', ''], id: 'WC401', bad: 'The new method does nothing.', fix: 'Implement it, or remove it.' },
];
const Rows = ({ found, all }) => lines.map((l, i) => (
  <li key={l.n} className={all || found.includes(i) ? 'is-found' : ''}>
    <span>{l.n}</span>
    <code>{l.code[0]}<mark data-lie={all ? undefined : i}>{l.code[1]}</mark>{l.code[2]}</code>
    <em>{l.id}</em>
    <p>{l.bad} <i>{l.fix}</i></p>
  </li>
));

// The agent says it is done, and the code looks fine. Under the lens it doesn't. The visitor holds the lens; if they don't,
// it goes looking by itself.
export default function Wirecheck() {
  const [box, seen] = useSeen(0.45);
  const area = useRef(null);
  const truth = useRef(null);
  const ring = useRef(null);
  const mouse = useRef(null);
  const [found, setFound] = useState(reduced ? lines.map((_, i) => i) : []);
  const done = found.length === lines.length;
  const known = useRef(found);
  known.current = found;

  useEffect(() => {
    if (!seen || reduced) return undefined;
    const p = { x: 0, y: 0, r: 0, rest: 0, on: -1, stay: 0 };
    return onFrame((_, dt) => {
      const r = area.current.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0 || covered(area.current, view.y)) return;
      const lies = [...area.current.querySelectorAll('[data-lie]')].map((m) => { const b = m.getBoundingClientRect(); return [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top]; });
      const left = lies.map((_, i) => i).filter((i) => !known.current.includes(i)), size = r.width * 0.1;
      const to = mouse.current || (left.length ? lies[left[0]] : null);
      p.r = damp(p.r, to ? size : 0, 6, dt);
      if (to) { p.x = damp(p.x, to[0], mouse.current ? 16 : 3.2, dt); p.y = damp(p.y, to[1], mouse.current ? 16 : 3.2, dt); }
      truth.current.style.clipPath = `circle(${p.r.toFixed(1)}px at ${p.x.toFixed(1)}px ${p.y.toFixed(1)}px)`;
      ring.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${(p.r / 100).toFixed(3)})`;
      // a lie is found once the lens has rested on it for a moment
      const hit = left.find((i) => Math.hypot((lies[i][0] - p.x) * 0.6, lies[i][1] - p.y) < size * 0.62) ?? -1;
      p.stay = hit >= 0 && hit === p.on ? p.stay + dt : 0;
      p.on = hit;
      if (p.stay > (mouse.current ? 0.12 : 0.75)) { p.stay = 0; setFound((f) => (f.includes(hit) ? f : [...f, hit])); }
    });
  }, [seen]);

  const move = (e) => { const r = area.current.getBoundingClientRect(); mouse.current = [e.clientX - r.left, e.clientY - r.top]; };
  return (
    <div ref={box} className="wc">
      <p className="wc__say"><span>agent</span>Added referral support. All tests pass. Done.</p>
      <div ref={area} className={`wc__area ${done ? 'is-done' : ''}`} data-cursor="none" onPointerMove={(e) => { if (e.pointerType === 'mouse') move(e); }} onPointerDown={move} onPointerLeave={() => { mouse.current = null; }}>
        <ol className="wc__code"><Rows found={found} /></ol>
        {!reduced && <ol ref={truth} className="wc__code wc__truth" aria-hidden="true"><Rows found={found} all /></ol>}
        {!reduced && <i ref={ring} className="wc__lens" />}
      </div>
      <div className="wc__foot" aria-live="polite">
        <p><b>{found.length} of 5</b> {done ? 'The agent can’t stop until these are fixed.' : 'It all looks right. Five things in it aren’t. Move the lens over the code.'}</p>
        {done && !reduced && <button type="button" className="wbtn" onClick={() => setFound([])}>Look again</button>}
      </div>
    </div>
  );
}
