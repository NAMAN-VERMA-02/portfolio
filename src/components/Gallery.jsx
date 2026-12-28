import { useEffect, useRef, useState } from 'react';
import { clamp, damp, easeOff, onFrame, pointer, reduced } from '../lib/motion.js';
import { patiently, whenNeeded } from '../lib/ready.js';
import { findProject } from '../data/projects.js';
import { profile } from '../data/profile.js';
import { Link } from '../router.jsx';

// The four tools and the person behind them, as a place: a dark hall you walk through by scrolling, with lit windows.
// The list is always there; with 3D its lines become the captions, one at a time, while you stand at a window.
export default function Gallery({ lies, title }) {
  const root = useRef(null), canvas = useRef(null);
  const [live, setLive] = useState(false);
  const [stop, setStop] = useState(0);
  const order = [...lies.slice(1), lies[0]]; // the portrait hangs at the end

  useEffect(() => {
    if (reduced) return undefined;
    let dead = false, cleanup = () => {};
    const el = canvas.current;
    const cancel = whenNeeded(root.current, () =>
      import('../gl/GalleryScene.js').then(async ({ GalleryScene, walk }) => {
        if (dead) return;
        const s = await patiently(() => new GalleryScene(el));
        cleanup = () => s.dispose();
        await s.load();
        if (dead) return;
        let px = 0, py = 0, p = 0, shown = 0;
        const draw = (t, dt) => {
          const r = root.current.getBoundingClientRect();
          if (r.top > innerHeight || r.bottom < 0) return;
          p = damp(p, clamp(-r.top / Math.max(1, r.height - innerHeight)), 9, dt);
          px = damp(px, pointer.seen ? (pointer.x / innerWidth) * 2 - 1 : Math.sin(t * 0.35) * 0.45, 3.4, dt);
          py = damp(py, pointer.seen ? (pointer.y / innerHeight) * 2 - 1 : Math.cos(t * 0.27) * 0.3, 3.4, dt);
          const w = walk(p);
          // a window turns from the claim to the truth when you come to stand in front of it, and stays that way
          for (let i = 0; i < 4; i++) if (w.stop >= i) s.on[i] = Math.min(1, s.on[i] + dt * 0.75);
          s.render({ ...w, px, py, t });
          const at = w.walking ? -1 : w.stop;
          if (at !== shown) setStop((shown = at));
        };
        const size = () => { s.resize(el.clientWidth, el.clientHeight); draw(0, 0); };
        const ro = new ResizeObserver(size);
        ro.observe(el);
        const slower = easeOff((q) => { s.q = q; size(); }, 0.45);
        const off = onFrame((t, dt) => { const r = root.current.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; draw(t, dt); slower(dt); });
        el.addEventListener('webglcontextlost', () => { off(); setLive(false); });
        setLive(true);
        cleanup = () => { off(); ro.disconnect(); s.dispose(); };
      }).catch(() => { /* no 3D: the list says it all */ }));
    return () => { dead = true; cancel(); cleanup(); };
  }, []);

  return (
    <section ref={root} id="hall" className={`hall ${live ? 'is-live' : ''}`} data-section="The gallery" data-tone="dark">
      <div className="hall__pin">
        <canvas ref={canvas} aria-hidden="true" />
        <h2 className={`hall__title ${stop === 0 ? 'is-on' : ''}`}>{title}</h2>
        <ol className="hall__list">
          {order.map((l, i) => (
            <li key={l.id} className={i === stop ? 'is-on' : ''}>
              <img src={l.shot ? `/still/${l.shot}-true.webp` : '/images/naman-cut.webp'} className={`hall__pic hall__pic--${l.shot || 'face'}`} style={{ background: l.ground }} alt="" loading="lazy" />
              {l.slug ? <Link to={`/work/${l.slug}`}>{l.slug}</Link> : <a href={`mailto:${profile.email}`}>Naman Verma</a>}
              <p>{l.slug ? findProject(l.slug).line : 'Third-year computer science student at KIET, graduating in 2028. Looking for a paid internship in software or AI engineering.'}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
