import { useEffect, useRef, useState } from 'react';
import { Link } from '../router.jsx';
import { finePointer, onFrame, pointer, reduced } from '../lib/motion.js';
import { profile } from '../data/profile.js';

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

function Time() {
  const [now, setNow] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const id = setInterval(() => setNow(clock.format(new Date())), 5000);
    return () => clearInterval(id);
  }, []);
  return <time>{now}</time>;
}

// The name stands on the bottom edge like a row of test pieces. Lean on a letter and it gives, shows its colours and springs back.
// The wheel lands right after it, as the full stop.
export default function Footer() {
  const name = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (reduced) return undefined;
    const el = name.current;
    const letters = [...el.querySelectorAll('b')].map((n, i) => ({ n, i, s: 0.06, v: 0, l: 0, shown: '' }));
    let seen = false, since = 0, box = null, down = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !seen) since = 0;
      seen = e.isIntersecting;
      box = null;
    });
    io.observe(el);
    const press = (e) => { down = e.type === 'pointerdown' && el.contains(e.target); if (down) { pointer.x = e.clientX; pointer.y = e.clientY; } };
    ['pointerdown', 'pointerup', 'pointercancel'].forEach((t) => addEventListener(t, press));
    const off = onFrame((_, dt) => {
      if (!seen) return;
      since += dt;
      if (!box || since % 0.4 < dt) { box = el.getBoundingClientRect(); letters.forEach((c) => { c.x = c.n.offsetLeft + c.n.offsetWidth / 2; c.w = c.n.offsetWidth; c.top = c.n.offsetTop; }); }
      const on = down || (finePointer && pointer.seen && pointer.y > box.top - 20 && pointer.y < box.bottom);
      for (const c of letters) {
        const dx = (pointer.x - box.left - c.x) / (c.w * 0.9), row = Math.abs(pointer.y - box.top - c.top - el.offsetHeight / 2) < box.height;
        const near = on && row ? Math.exp(-dx * dx) : 0;
        c.l += ((near * (down ? 1 : 0.5)) - c.l) * Math.min(1, dt * 14);
        const want = since < 0.12 + c.i * 0.05 ? 0.06 : 1 - c.l * 0.62;
        // a stiff spring with little damping, in two half steps to stay stable
        for (let k = 0; k < 2; k++) { c.v += ((want - c.s) * 260 - c.v * 15) * (dt / 2); c.s += c.v * (dt / 2); }
        const shown = `${c.s.toFixed(3)} ${c.l.toFixed(2)}`;
        if (shown === c.shown) continue;
        c.shown = shown;
        c.n.style.transform = `scaleY(${Math.max(0.04, c.s).toFixed(3)})`;
        c.n.style.setProperty('--l', Math.min(1, c.l * 2.4).toFixed(2));
      }
    });
    return () => {
      off();
      io.disconnect();
      ['pointerdown', 'pointerup', 'pointercancel'].forEach((t) => removeEventListener(t, press));
    };
  }, []);

  const copy = () => navigator.clipboard.writeText(profile.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => {});
  return (
    <footer className="foot" data-section="Goodbye">
      <div className="foot__top wrap">
        <div className="foot__mail">
          <p>Write to me</p>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <button type="button" className="btn btn--line" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy address'}</span></button>
        </div>
        <nav aria-label="Pages">
          <Link to="/work">Work</Link><Link to="/about">About</Link><Link to="/codex">CodeX 3.0</Link><Link to="/contact">Contact</Link>
        </nav>
        <nav aria-label="Elsewhere">
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
        </nav>
        <p className="foot__time">It’s <Time /> in Ghaziabad, India.<br />© {new Date().getFullYear()} Naman Verma</p>
      </div>
      <div className="foot__stand wrap">
        <div ref={name} className="foot__name" aria-hidden="true" data-cursor="Press">
          {['NAMAN', 'VERMA'].map((w, k) => <span key={w}>{[...w].map((c, i) => <b key={`${k}${i}`} data-c={c}>{c}</b>)}</span>)}
        </div>
      </div>
    </footer>
  );
}

// Under the home page's last screen, which already has the email and the résumé: one line, and the promise kept that the page owns up.
export function QuietFooter() {
  return (
    <footer className="quiet" data-section="Goodbye" data-tone="dark">
      <p>I made up the five lies at the top of this page.</p>
      <nav aria-label="More">
        <Link to="/work">Work</Link><Link to="/about">About</Link><Link to="/codex">CodeX 3.0</Link><Link to="/film">Film</Link>
        <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
      </nav>
      <p>© {new Date().getFullYear()} Naman Verma</p>
    </footer>
  );
}
