import { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../router.jsx';
import { lockScroll, onFrame, view } from '../lib/motion.js';
import { sectionAt } from '../lib/sections.js';
import { toggleTheme, useLight } from '../lib/theme.js';
import { profile } from '../data/profile.js';
import Decrypt from './Decrypt.jsx';
import Fiducial from './Fiducial.jsx';

const links = [
  { to: '/work', label: 'Work' },
  { to: '/about', label: 'About' },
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
    let was = null, last = view.y, turn = view.y, away = false;
    return onFrame(() => {
      // it steps aside while you read down the page and comes back as soon as you scroll up
      const y = view.y, down = y > last;
      if (down === away) turn = last;
      if (y !== last && Math.abs(y - turn) > (down ? 60 : 12)) away = down && y > 120;
      last = y;
      const under = sectionAt(view.y + 34);
      bar.current?.classList.toggle('is-away', away && !under?.el.matches('.hall.is-live')); // the long walk keeps the résumé in reach
      const tone = under?.tone || '', key = `${under?.name}${tone}`;
      if (was === key || !bar.current) return;
      was = key;
      bar.current.dataset.on = tone;
      // on the black and white pages the menu turns light where something dark passes under it
      bar.current.classList.toggle('is-inverting', tone === 'light' && !!under?.el.matches('.lie'));
      bar.current.style.setProperty('--under', tone === 'hero' || under?.el.matches('.lie, .hall.is-live') ? 'transparent' : (under && getComputedStyle(under.el).getPropertyValue('--top')) || 'var(--bg)');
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
        <Decrypt text="Naman Verma" />
      </Link>
      <nav className="bar__nav" aria-label="Main">
        {links.map((l) => (
          <Link key={l.to} to={l.to} aria-current={path.startsWith(l.to) ? 'page' : undefined}>{l.label}</Link>
        ))}
        <a href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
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
        <i className={light ? 'is-turned' : ''}><Fiducial /></i>
      </button>
      <button ref={menuBtn} className="bar__menu" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
      <div id="menu" className="menu" inert={open ? undefined : ''}>
        {[{ to: '/', label: 'Home' }, ...links].map((l) => (
          <Link key={l.to} to={l.to} onClick={() => setOpen(false)}>{l.label}</Link>
        ))}
        <a href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
      </div>
    </header>
  );
}
