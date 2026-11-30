import { useEffect, useRef, useState } from 'react';
import { Link } from '../router.jsx';
import { profile } from '../data/profile.js';
import '../styles/hero.css';

// One primary action and three quiet links (Hick's law: fewer choices, faster pick).
const links = [
  { label: 'About', to: '/about' },
  { label: 'Journey', to: '/journey' },
  { label: 'Contact', to: '/contact' },
];

// Swipe (or tap a dot) to switch photos. `pos` keeps the face in frame when cropped.
const photos = [
  { src: '/images/photo2.jpg', pos: '50% 30%', alt: 'Naman Verma in a black suit, arms crossed, under a blue sky' },
  { src: '/images/photo3.jpg', pos: '60% 30%', alt: 'Naman on a street in Delhi NCR wearing an event lanyard' },
];

export default function Hero() {
  const ref = useRef(null);
  const touch = useRef(null);
  const [progress, setProgress] = useState(0);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const bar = el.getBoundingClientRect().top + window.scrollY; // height of the fixed top bar
      const scrollable = el.offsetHeight - (window.innerHeight - bar);
      const p = scrollable > 0 ? (bar - el.getBoundingClientRect().top) / scrollable : 0;
      setProgress(Math.min(1, Math.max(0, p)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // The cursor only ever uncovers a circle of the colour photo, never all of it,
  // so there's always more to see (Zeigarnik). Writes CSS vars, no re-render.
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return; // a scroll, not a swipe
    setShot((i) => (i + (dx < 0 ? 1 : photos.length - 1)) % photos.length);
  };

  const current = photos[shot];
  const photo = { transform: `scale(${1 + progress * 0.35})`, objectPosition: current.pos };

  return (
    <section className="hero" id="top" ref={ref} aria-label="Introduction">
      <div className="hero__sticky" onPointerMove={onMove} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <img key={`b${shot}`} className="hero__photo hero__photo--base" src={current.src} alt="" style={photo} />
        <img key={`r${shot}`} className="hero__photo hero__photo--reveal" src={current.src} alt={current.alt} style={photo} />
        <div className="hero__shade" style={{ opacity: 0.25 + progress * 0.5 }} />

        <div className="hero__content">
          <p className="hero__role">
            {profile.degree} · KIET · Class of {profile.graduation}
          </p>
          <h1 className="hero__name">
            <span className="hero__line">
              <span>Naman</span>
            </span>
            <span className="hero__line">
              <span style={{ animationDelay: '0.12s' }}>Verma</span>
            </span>
          </h1>
          <div className="hero__actions">
            <Link to="/work" label="Work" className="hero__cta" data-cursor="Open">
              See my work <span className="arrow">→</span>
            </Link>
            <nav className="hero__links" aria-label="More">
              {links.map((l) => (
                <Link key={l.to} to={l.to} label={l.label}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        <div className="hero__dots" role="group" aria-label="Photos">
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              aria-label={`Photo ${i + 1} of ${photos.length}`}
              aria-pressed={i === shot}
              onClick={() => setShot(i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
