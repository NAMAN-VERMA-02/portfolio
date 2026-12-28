import { useEffect, useRef, useState } from 'react';
import { clamp, damp, easeOff, lockScroll, onFrame, pointer, ramp, reduced, scrollTo } from '../lib/motion.js';
import { patiently, whenNeeded } from '../lib/ready.js';
import { AFTER, LENGTH, THERE, UNIT, facing, hung, screensTo, spot, walk } from '../gl/walk.js';
import { useMerged } from '../lib/useMerged.js';
import { findProject, projects } from '../data/projects.js';
import { Link } from '../router.jsx';
import Decrypt from './Decrypt.jsx';
import PullRequests from './PullRequests.jsx';

const TOOLS = 4, PLATE = 4, WALL = 5; // where each part of the captions begins
const live = !reduced;

// Everything I have built, as a place: a dark hall you walk through by scrolling. Four windows with the tools, a plate mended with
// gold for the merged pull requests, a wall with the other projects, and my portrait at the end, where the page's last screen takes over.
// The words are ordinary text, the captions, one at a time. Until there is 3D, or without it, each brings its own picture.
// With reduced motion they are a plain list.
export default function Gallery({ lies, rest, title }) {
  const root = useRef(null), canvas = useRef(null), wall = useRef(null), dialog = useRef(null);
  const over = useRef(-1); // the picture pointed at; the next real scroll takes over again
  const [item, setItem] = useState(0);
  const { list, checked } = useMerged();
  const merged = useRef({});
  merged.current = { count: list.length, checked };

  useEffect(() => {
    if (!live) return undefined;
    let dead = false, scene = null, ready = false, mended = 0, busy = false, cleanup = () => {};
    let px = 0, py = 0, s = 0, shown = 0, from = 0, near = false, placed = '';
    const el = canvas.current, last = document.querySelector('#hire'), lamp = [...hung(0)];

    const off = onFrame((t, dt) => {
      if (ready && !busy && mended !== merged.current.count) {
        const { count } = merged.current;
        busy = true;
        scene.mend(count).catch(() => {}).then(() => { mended = count; busy = false; });
      }
      const r = root.current.getBoundingClientRect(), H = innerHeight;
      if (r.top > H || r.bottom < 0) return;
      const want = clamp(-r.top / H / UNIT, 0, LENGTH);
      s = Math.abs(want - s) > 3 ? want : damp(s, want, 9, dt); // a jump does not have to be walked
      px = damp(px, pointer.seen ? (pointer.x / innerWidth) * 2 - 1 : Math.sin(t * 0.35) * 0.45, 3.4, dt);
      py = damp(py, pointer.seen ? (pointer.y / H) * 2 - 1 : Math.cos(t * 0.27) * 0.3, 3.4, dt);
      const w = el.clientWidth, h = el.clientHeight, face = last.querySelector('.lie__said .lie__face').getBoundingClientRect(), top = last.querySelector('.lie__pin').getBoundingClientRect().top;
      const view = walk(s, facing({ x: face.left + face.width / 2, y: face.top - top + face.height / 2, h: face.height }, w, h), w / h < 0.8);

      let now = view.item;
      if (over.current >= 0 && (Math.abs(r.top - from) > H * 0.12 || now < WALL || now >= AFTER)) over.current = -1;
      if (over.current < 0) from = r.top;
      else now = WALL + over.current;
      // until there is a hall to look at, the last caption stays, with its picture
      if (now !== shown && (ready || (now >= 0 && now !== THERE))) setItem((shown = now));
      const spotlit = hung(clamp(now - WALL, 0, 8));
      if (now >= WALL && now < AFTER) lamp.forEach((v, i) => { lamp[i] = damp(v, spotlit[i], 5, dt); });
      if (!ready) return;

      // a window turns from the claim to the truth when you come to stand in front of it, and stays that way
      for (let i = 0; i < TOOLS; i++) if (view.item >= i && (i || r.top < H * 0.15)) scene.on[i] = Math.min(1, scene.on[i] + dt * 0.75);
      // the gold waits for the count: this page checks its own claim too
      if (view.item >= PLATE && merged.current.checked !== undefined && mended === merged.current.count) scene.on[PLATE] = Math.min(1, scene.on[PLATE] + dt * 0.6);
      scene.render({ ...view, px, py, t, lampAt: lamp });
      const close = view.lamp > 0.02;
      if (close !== near) wall.current.style.visibility = (near = close) ? 'visible' : '';
      if (!close) return;
      const place = scene.onWall(w, h);
      if (place !== placed) wall.current.style.transform = placed = place;
      wall.current.style.opacity = ramp(view.lamp, 0.5, 1).toFixed(2);
    });

    const cancel = whenNeeded(root.current, () =>
      import('../gl/GalleryScene.js').then(async ({ GalleryScene }) => {
        if (dead) return;
        scene = await patiently(() => new GalleryScene(el));
        cleanup = () => scene.dispose();
        await scene.load();
        if (dead) return;
        const size = () => scene.resize(el.clientWidth, el.clientHeight);
        const ro = new ResizeObserver(size);
        ro.observe(el);
        const slower = easeOff((q) => { scene.q = q; size(); }, 0.45);
        const slow = onFrame((t, dt) => { const r = root.current.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) slower(dt); });
        el.addEventListener('webglcontextlost', () => { ready = false; el.classList.remove('is-drawn'); });
        size();
        ready = true;
        el.classList.add('is-drawn');
        cleanup = () => { slow(); ro.disconnect(); scene.dispose(); };
      }).catch(() => { /* no 3D: the pictures stay */ }), '450%');
    return () => { dead = true; off(); cancel(); cleanup(); };
  }, []);

  // by keyboard: a link further on brings you to its place in the hall
  const goTo = (e) => {
    const i = e.target.closest('[data-item]')?.dataset.item;
    if (live && i && +i !== item && e.target.matches(':focus-visible')) scrollTo(root.current.offsetTop + screensTo(+i) * innerHeight, true);
  };
  const cap = (i) => ({ className: i === item ? 'is-on' : '', 'data-item': i });
  const turn = (i) => ({ run: live ? i === item : undefined, delay: 150 }); // the letters settle as the caption arrives
  const read = (open) => { lockScroll(open); if (open) dialog.current.showModal(); };
  const repos = new Set(list.map((p) => p.repo)).size;

  return (
    <>
      <PullRequests ref={dialog} list={list} onClose={() => read(false)} />{/* outside the hall, whose styles hide every caption but one */}
      <section ref={root} id="hall" className={`hall ${live ? 'is-live' : ''}`} style={{ '--walk': LENGTH * UNIT }} data-section="The gallery" data-tone={item === THERE ? 'light' : 'dark'} onFocus={goTo}>
        <div className={`hall__pin ${item >= WALL && item < AFTER ? 'is-wall' : item === THERE ? 'is-there' : item === PLATE ? 'is-plate' : ''}`}>
          <canvas ref={canvas} aria-hidden="true" />
          {live && (
            <div ref={wall} className="hall__wall" aria-hidden="true">
              {rest.map((p, k) => <Link key={p.slug} to={`/work/${p.slug}`} tabIndex={-1} className={item === WALL + k ? 'is-on' : k % 2 && item > WALL + k ? 'is-past' : ''} style={spot(k)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') over.current = k; }}><span>{p.title}</span></Link>)}
            </div>
          )}

          <div className="hall__part">
            <h2 className={item === 0 ? 'is-on' : ''}>{title}</h2>
            <ol>
              {lies.slice(1).map((l, i) => (
                <li key={l.id} {...cap(i)}>
                  <img src={`/still/${l.shot}-true.webp`} className={`hall__pic hall__pic--${l.shot}`} style={{ background: l.ground }} alt="" loading="lazy" />
                  <Link className="hall__name" to={`/work/${l.slug}`} data-carry={`${l.slug}-title`}><Decrypt text={l.slug} {...turn(i)} /></Link>
                  <p>{findProject(l.slug).line}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="hall__part">
            <h2 className={item === PLATE ? 'is-on' : ''}>Merged into other people’s projects</h2>
            <ol>
              <li {...cap(PLATE)}>
                <img src="/still/plate.webp" className="hall__pic" alt="" loading="lazy" />
                <button type="button" className="hall__name" onClick={() => read(true)}><Decrypt text={`${list.length} pull requests`} hi={`${list.length} पुल रिक्वेस्ट`} {...turn(PLATE)} /></button>
                <div>
                  <p>One seam of gold for each, in {repos} projects, reviewed and merged by the people who run them. {checked ? 'Counted on GitHub just now.' : 'Counted on GitHub on 28 December 2026.'}</p>
                  <p>A LiteLLM maintainer also credited <a href="https://github.com/BerriAI/litellm/issues/34732#issuecomment-7824202386" target="_blank" rel="noreferrer">my reproduction of a budget bypass</a>, where 30 parallel calls spent three times a session’s cap.</p>
                  <p className="row"><button type="button" className="lie__btn" onClick={() => read(true)}>Read all {list.length}</button></p>
                </div>
              </li>
            </ol>
          </div>

          <div className="hall__part hall__part--wall">
            <h2 className={item >= WALL && item < AFTER ? 'is-on' : ''}><span>Nine more things I’ve built</span> <Link to="/work" data-item={WALL}>All {projects.length} projects</Link></h2>
            <ol>
              {rest.map((p, k) => (
                <li key={p.slug} {...cap(WALL + k)}>
                  <img src={p.image} className="hall__pic" alt="" loading="lazy" />
                  <Link className="hall__name" to={`/work/${p.slug}`} data-carry={`${p.slug}-title`}><Decrypt text={p.title} {...turn(WALL + k)} /></Link>
                  <p>{p.line} {p.live && <a href={p.live} target="_blank" rel="noreferrer">Open it live</a>}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="hall__part hall__part--words">
            <p {...cap(AFTER)}><Decrypt text="AI agents tell real lies every day, and sound just as sure. I build the tools that catch them." {...turn(AFTER)} /> <Link to="/film">There is a short film about it.</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}
