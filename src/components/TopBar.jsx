import { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../router.jsx';
import { lockScroll, onFrame } from '../lib/motion.js';
import { toggleTheme, useLight } from '../lib/theme.js';
import { profile } from '../data/profile.js';
import Decrypt from './Decrypt.jsx';
import Fiducial from './Fiducial.jsx';

const links = [
  { to: '/work', label: 'Work' },
  { to: '/about', label: 'About' },
  { to: '/codex', label: 'CodeX 3.0' },
  { to: '/contact', label: 'Contact' },
];

export default function TopBar() {
  const { path } = useRouter();
  const light = useLight();
  const bar = useRef(null);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef(null);

  // Project sections bring their own colours, so the bar takes its ink from whatever is under it.
  useEffect(() => {
    let wait = 0;
    return onFrame((t) => {
      if (t < wait) return;
      wait = t + 0.1;
      let under = null;
      document.querySelectorAll('[data-tone]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top <= 34 && r.bottom > 34) under = el;
      });
      const tone = under?.dataset.tone || '';
      if (!bar.current || (bar.current.dataset.on === tone && bar.current.under === under)) return;
      bar.current.dataset.on = tone;
      bar.current.under = under;
      bar.current.style.setProperty('--under', tone === 'hero' ? 'transparent' : (under && getComputedStyle(under).getPropertyValue('--top')) || 'var(--bg)');
    });
  }, [path]);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    lockScroll(open);
    if (!open) return undefined;
    const key = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      menuBtn.current?.focus();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [open]);

  return (
    <header ref={bar} className={`bar ${open ? 'is-open' : ''}`}>
      <Link to="/" className="bar__home" aria-label="Naman Verma, home">
        <Fiducial />
        <Decrypt text="Naman Verma" hover />
      </Link>
      <nav className="bar__nav" aria-label="Main">
        {links.map((l) => (
          <Link key={l.to} to={l.to} aria-current={path.startsWith(l.to) ? 'page' : undefined}><Decrypt text={l.label} hover /></Link>
        ))}
        <a href={profile.cv} target="_blank" rel="noreferrer"><Decrypt text="Résumé" hover /></a>
      </nav>
      <button
        className="bar__theme"
        type="button"
        aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          toggleTheme(r.left + r.width / 2, r.top + r.height / 2);
        }}
      >
        <span>{light ? 'Light' : 'Dark'}</span>
        <i className={light ? 'is-turned' : ''}><Fiducial /></i>
      </button>
      <button ref={menuBtn} className="bar__menu" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
      <div id="menu" className="menu" inert={open ? undefined : ''}>
        {[{ to: '/', label: 'Home' }, ...links].map((l) => (
          <Link key={l.to} to={l.to} onClick={() => setOpen(false)}><Decrypt text={l.label} run={open} /></Link>
        ))}
        <a href={profile.cv} target="_blank" rel="noreferrer"><Decrypt text="Résumé" run={open} /></a>
      </div>
    </header>
  );
}
