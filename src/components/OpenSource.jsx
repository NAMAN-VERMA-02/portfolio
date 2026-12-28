import { useEffect, useRef, useState } from 'react';
import { fixesInHindi } from '../data/hindi.js';
import { clamp, damp, easeOff, onFrame, pointer, ramp, reduced } from '../lib/motion.js';
import { patiently, whenNeeded } from '../lib/ready.js';
import { useLight } from '../lib/theme.js';
import { useMerged } from '../lib/useMerged.js';
import { cover, film } from '../gl/film.js';
import Decrypt from './Decrypt.jsx';
import '../styles/oss.css';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen'];
const FIRST = 8; // rows shown before the visitor asks for the rest
const FRAMES = 36; // pictures of the plate coming together, for browsers without 3D: tools/film.mjs
// at p, the way through the section: how far apart the pieces are, and how far the gold has run in seam i of n
const gapAt = (p) => 1 - ramp(p, 0.02, 0.32);
const fillAt = (p, i, n) => clamp((p - 0.28 - (i * 0.56) / n) / 0.1);

// Other people's projects, mended: a plate comes back together, and every seam of gold is one merged pull request.
export default function OpenSource() {
  const list = useMerged();
  const root = useRef(null);
  const plate = useRef(null);
  const canvas = useRef(null);
  const still = useRef(null);
  const rows = useRef(null);
  const state = useRef({ p: 0, hot: -1, breaking: 0, held: false });
  const [live, setLive] = useState(false);
  const [near, setNear] = useState(false);
  const [hot, setHot] = useState(-1);
  const [all, setAll] = useState(false);
  const light = useLight();
  // grouped by project, newest first; a row and its seam share the same place in this order
  const repos = [...new Set(list.map((p) => p.repo))], fixes = repos.flatMap((r) => list.filter((p) => p.repo === r).map((p, i) => ({ ...p, first: i === 0 })));
  // the newest from every project first, so the short list shows the spread
  const heads = fixes.flatMap((p, i) => (p.first ? [i] : []));
  const brief = new Set([...new Set([...heads, ...fixes.keys()])].slice(0, Math.max(FIRST, heads.length)));
  const now = useRef({});
  now.current = { n: fixes.length, light };
  const point = (i) => { state.current.hot = i; setHot(i); };

  // where the scroll is, shared by the scene, its pictures and the rows
  useEffect(() => {
    const s = state.current;
    if (reduced) { s.p = 1; rows.current.querySelectorAll('li').forEach((li) => li.style.setProperty('--gold', 1)); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '60% 0px' });
    io.observe(root.current);
    let was = '';
    const off = onFrame((_, dt) => {
      const r = root.current.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) return;
      const pinned = r.height > innerHeight * 1.6 && innerWidth >= 1000, b = plate.current.getBoundingClientRect();
      s.p = pinned ? clamp((innerHeight * 0.35 - r.top) / (r.height - innerHeight * 0.65)) : clamp((innerHeight * 0.95 - b.top) / (innerHeight * 1.05));
      s.breaking = damp(s.breaking, s.held ? 1 : 0, s.held ? 14 : 1.6, dt);
      const { n } = now.current, key = Math.round(s.p * 300) + ':' + Math.round(s.breaking * 50);
      if (key === was) return;
      was = key;
      [...rows.current.children].forEach((li, i) => li.style.setProperty('--gold', (fillAt(s.p, i, n) * clamp(1.15 - s.breaking * 1.4)).toFixed(3)));
    });
    const letGo = () => { s.held = false; };
    addEventListener('pointerup', letGo);
    addEventListener('pointercancel', letGo);
    return () => { off(); io.disconnect(); removeEventListener('pointerup', letGo); removeEventListener('pointercancel', letGo); };
  }, []);

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const cancel = whenNeeded(root.current, () =>
      import('../gl/PlateScene.js').then(async ({ PlateScene }) => {
        if (dead) return;
        const el = canvas.current, s = await patiently(() => new PlateScene(el)), a = state.current;
        cleanup = () => s.dispose();
        await s.load();
        if (dead) return;
        const lamp = [-0.3, 0.6], draw = (t) => {
          const { n, light: day_ } = now.current, open = Math.max(gapAt(a.p), a.breaking * 0.5);
          s.render({ gap: open, fill: Array.from({ length: n }, (_, i) => fillAt(a.p, i, n) * clamp(1.15 - a.breaking * 1.4)), hot: a.hot, light: day_ ? 1 : 0, lamp, t });
        };
        const size = () => { s.resize(el.clientWidth, el.clientHeight); draw(0); };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(el);
        const ease = easeOff((q) => { s.q = q; size(); });
        const off = reduced ? () => {} : onFrame((t, dt) => {
          const r = el.getBoundingClientRect();
          if (r.top > innerHeight || r.bottom < 0) return;
          // the pointer is the lamp; without one it swings slowly
          const x = pointer.seen ? ((pointer.x - r.left) / r.width) * 2 - 1 : Math.sin(t * 0.5) * 0.7, y = pointer.seen ? 1 - ((pointer.y - r.top) / r.height) * 2 : 0.35 + Math.cos(t * 0.4) * 0.35;
          lamp[0] = damp(lamp[0], clamp(x, -1.5, 1.5), 6, dt);
          lamp[1] = damp(lamp[1], clamp(y, -1.4, 1.4), 6, dt);
          draw(t);
          ease(dt);
        });
        el.addEventListener('webglcontextlost', () => { off(); setLive(false); });
        setLive(true);
        cleanup = () => { off(); ro.disconnect(); s.dispose(); };
      }).catch(() => { /* no 3D: the pictures stay */ }));
    return () => { dead = true; cancel(); cleanup(); };
  }, []);

  useEffect(() => {
    if (live || (!near && !reduced)) return undefined;
    const draw = film(still.current, 'plate', FRAMES, cover), a = state.current;
    if (reduced) { draw(1); return undefined; }
    return onFrame(() => draw(clamp(a.p * clamp(1 - a.breaking * 0.9))));
  }, [live, near]);

  // which seam is under the pointer; the same sum the shader does
  const over = async (e) => {
    if (e.pointerType !== 'mouse' || state.current.p < 0.4) return;
    const r = plate.current.getBoundingClientRect(), x = (((e.clientX - r.left) / r.width) * 2 - 1) * 1.13, y = (1 - ((e.clientY - r.top) / r.height) * 2) * 1.13;
    const { seamAt } = await import('../gl/PlateScene.js');
    point(Math.hypot(x, y) < 0.95 ? seamAt(x, y, fixes.length) : -1);
  };

  return (
    <section ref={root} className={`oss ${reduced ? 'is-still' : ''}`} id="open-source" data-section="Open source">
      <div className="oss__stage">
        <div ref={plate} className={`oss__plate ${live ? 'is-live' : ''}`} data-cursor="Break it again" onPointerMove={over} onPointerLeave={() => point(-1)} onPointerDown={(e) => { if (!e.button) state.current.held = true; }} role="img" aria-label="A dark glazed plate that had broken, mended with seams of gold">
          <canvas ref={still} aria-hidden="true" />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
        <div className="oss__text">
          <h2><Decrypt text={`${words[list.length] || list.length} pull requests merged into other people’s projects`} hi={fixesInHindi(list.length)} /></h2>
          <p>Each seam of gold is one pull request, reviewed and merged by that project’s own maintainers. Friends’ and teammates’ repositories don’t count.</p>
          <ol ref={rows} className="oss__rows">
            {fixes.map((p, i) => (
              <li key={`${p.repo}${p.n}`} className={hot === i ? 'is-hot' : ''} hidden={!all && !brief.has(i)}>
                <a href={`https://github.com/${p.repo}/pull/${p.n}`} target="_blank" rel="noreferrer" onPointerEnter={() => point(i)} onPointerLeave={() => point(-1)} onFocus={() => point(i)} onBlur={() => point(-1)}>
                  <b className={p.first ? '' : 'sr-only'}>{p.repo.split('/')[1]}</b><span>{p.title}</span><time dateTime={p.on}>{day.format(new Date(p.on))}</time>
                </a>
              </li>
            ))}
          </ol>
          {!all && fixes.length > brief.size && <p><button type="button" className="btn btn--line" onClick={() => setAll(true)}>Show all {fixes.length}</button></p>}
          <p className="oss__note">
            A LiteLLM maintainer also credited <a href="https://github.com/BerriAI/litellm/issues/34732#issuecomment-7824202386" target="_blank" rel="noreferrer">my reproduction of a budget bypass</a>, where 30 parallel calls spent three times a session’s cap.
          </p>
        </div>
      </div>
    </section>
  );
}
