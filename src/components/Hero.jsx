import { useEffect, useRef, useState } from 'react';
import { clamp, damp, easeOff, onFrame, pointer, ramp, reduced } from '../lib/motion.js';
import { isLight } from '../lib/theme.js';
import { introDone, markReady, markSettled, patiently } from '../lib/ready.js';
import { Link } from '../router.jsx';
import { profile } from '../data/profile.js';
import { findProject } from '../data/projects.js';
import { useMerged } from '../lib/useMerged.js';
import Decrypt from './Decrypt.jsx';
import ElasticName from './ElasticName.jsx';

const and = new Intl.ListFormat('en-GB');
const FACES = ['studio', 'dp', 'event'];
// which of the hero's five moments p, the way through the section, is in
const beatAt = (p) => (p < 0.2 ? 0 : p < 0.3 ? 1 : p < 0.6 ? 2 : p < 0.74 ? 3 : 4);

// One sticky stage. Scrolling loads the portrait until it comes apart, then it re-forms as the next one.
// Holding it does the same on the spot.
export default function Hero() {
  const root = useRef(null);
  const canvas = useRef(null);
  const meter = useRef(null);
  const load = useRef(0);
  const holding = useRef(false);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false); // no 3D here, or it was taken away
  const [beat, setBeat] = useState(0);
  const [held, setHeld] = useState(0);
  const fixes = useMerged();
  const where = and.format([...new Set(fixes.map((p) => p.repo.split('/')[1]))].reverse());

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    if (reduced) {
      markReady();
      return undefined;
    }
    const opened = performance.now();
    const cellsFile = fetch('/portraits/cells.bin').then((r) => r.arrayBuffer());
    import('../gl/PortraitScene.js').then(async ({ PortraitScene }) => {
      const cells = new Uint8Array(await cellsFile);
      if (dead) return;
      const small = innerWidth < 800;
      let scene;
      try {
        scene = await patiently(() => new PortraitScene(canvas.current, cells, small ? { rows: 210 } : {}), () => {
          markReady(); // no WebGL for now: the photo underneath stays, and the words follow the scroll without it
          markSettled();
          if (!dead) setFlat(true);
        });
      } catch {
        return;
      }
      if (dead) { scene.dispose(); return; }
      const u = scene.u;
      await Promise.all([scene.slot('A', FACES[0]), scene.slot('B', 'campus')]).catch(() => {});
      if (dead) { scene.dispose(); return; }

      let W = 0, H = 0;
      const place = () => {
        W = canvas.current.clientWidth;
        H = canvas.current.clientHeight;
        scene.resize(W, H);
        const a = W / H;
        if (a < 0.85) {
          const s = Math.min(0.66, a * 1.28);
          u.uA.value.set(0, 0.4 - s, s, 0);
          u.uB.value.set(0, 0.42 - s * 0.86, s * 0.86, 0);
        } else {
          u.uA.value.set(0, -0.5, 0.93, 0);
          u.uB.value.set(Math.min(a * 0.25, 0.48), -0.5, 0.96, 0);
        }
      };
      place();

      u.uLight.value = isLight() ? 1 : 0;
      await scene.warm();
      if (dead) { scene.dispose(); return; }
      const ro = new ResizeObserver(place);
      ro.observe(canvas.current);
      // the first thing you see is the portrait pulling itself together, unless a slow load has already shown the photo
      const arriving = scrollY < innerHeight * 0.2 && (!introDone() || performance.now() - opened < 1500);
      const settled = () => { markSettled(); setReady(true); };
      if (!arriving) settled();
      let began = 0;
      const ease = easeOff((q) => scene.setQuality(q));
      let outVar = -1;
      let face = 0, burst = arriving ? 1 : 0, phase = arriving ? 'arrive' : 'rest', hover = 0, seen = true, shown = -1, lastBeat = -1;
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
      io.observe(root.current);
      const cur = { x: 0, y: 0.1 };

      const off = onFrame((t, dt) => {
        if (!seen) return;
        const r = root.current.getBoundingClientRect();
        const p = clamp(-r.top / (r.height - innerHeight));
        const apart = ramp(p, 0.04, 0.34) * (1 - ramp(p, 0.56, 0.86));
        const swap = ramp(p, 0.42, 0.68);

        // press and hold
        const can = p < 0.06 || p > 0.9;
        u.uHold.value = damp(u.uHold.value, holding.current && can && phase === 'rest' ? 1 : 0, holding.current ? 1.7 : 6, dt);
        if (phase === 'rest' && u.uHold.value > 0.9) phase = 'burst';
        if (phase === 'burst') {
          burst = Math.min(1, burst + dt * 1.5);
          if (burst === 1) {
            phase = 'swap';
            if (p < 0.5) {
              face = (face + 1) % FACES.length;
              scene.slot('A', FACES[face]).catch(() => {}).then(() => { phase = 'form'; });
            } else phase = 'form';
          }
        }
        if (phase === 'arrive') {
          // by the clock, not by frames: a slow machine draws fewer steps but still finishes on time
          if (introDone()) burst = clamp(1 - (performance.now() - (began ||= performance.now())) / 1600);
          if (burst === 0) {
            phase = 'rest';
            FACES.slice(1).forEach((f) => scene.load(f).catch(() => {}));
            settled();
          }
        }
        if (phase === 'form') {
          burst = Math.max(0, burst - dt * 0.75);
          if (burst === 0) {
            phase = 'rest';
            holding.current = false;
            setHeld((n) => n + 1);
          }
        }

        const eb = burst * burst * (3 - 2 * burst);
        u.uBreak.value = Math.max(apart, eb);
        u.uMix.value = swap;
        u.uTime.value = t;
        u.uLight.value = isLight() ? 1 : 0;

        const px = pointer.seen || holding.current ? (pointer.x - W / 2) / H : Math.sin(t * 0.5) * 0.34;
        const py = pointer.seen || holding.current ? (H / 2 - (pointer.y - canvas.current.getBoundingClientRect().top)) / H : 0.18 + Math.cos(t * 0.37) * 0.16;
        cur.x = damp(cur.x, px, 7, dt);
        cur.y = damp(cur.y, py, 7, dt);
        u.uCur.value.set(cur.x, cur.y, (0.55 + u.uHold.value * 1.6) * (1 - apart * 0.7));
        u.uRot.value.set(clamp((cur.x - (swap < 0.5 ? u.uA : u.uB).value.x) * 0.12, -0.07, 0.07), clamp(-cur.y * 0.06, -0.03, 0.03));
        const P = swap < 0.5 ? u.uA.value : u.uB.value;
        u.uHit.value.set((cur.x - P.x) / (P.z * 0.8) + 0.5, (cur.y - P.y) / P.z);
        hover = damp(hover, pointer.seen ? 0.85 : 0.35, 4, dt);
        u.uHover.value = hover * (1 - u.uBreak.value);

        load.current = Math.max(ramp(p, 0.02, 0.2), u.uHold.value * 0.1 + eb * 0.28);
        const gone = Math.round(ramp(p, 0.07, 0.2) * 100) / 100;
        if (gone !== outVar) root.current.style.setProperty('--out', (outVar = gone));
        const pct = Math.round(Math.max(u.uHold.value * 1.05, eb, 0) * 100);
        if (pct !== shown && meter.current) {
          shown = pct;
          meter.current.textContent = Math.min(100, pct);
        }
        const b = beatAt(p);
        if (b !== lastBeat) {
          lastBeat = b;
          setBeat(b);
        }
        scene.render();
        ease(dt);
      });
      scene.render();
      setLive(true);
      markReady();
      setFlat(false);
      canvas.current.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setLive(false); setFlat(true); });
      canvas.current.addEventListener('webglcontextrestored', () => { if (!dead) { setLive(true); setFlat(false); } });
      cleanup = () => {
        off();
        ro.disconnect();
        io.disconnect();
        scene.dispose();
      };
    }).catch(markReady);
    const up = () => { holding.current = false; };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      dead = true;
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (!flat) return undefined;
    let was = -1;
    return onFrame(() => {
      const r = root.current.getBoundingClientRect();
      if (r.bottom < 0) return;
      const p = clamp(-r.top / (r.height - innerHeight)), out = Math.round(ramp(p, 0.07, 0.2) * 100) / 100, b = beatAt(p);
      root.current.style.setProperty('--out', out);
      root.current.style.setProperty('--apart', Math.round(ramp(p, 0.05, 0.3) * 100) / 100);
      load.current = ramp(p, 0.02, 0.2);
      if (b !== was) setBeat((was = b));
    });
  }, [flat]);

  const press = (e) => {
    if (e.button > 0) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    holding.current = true;
  };

  return (
    <section ref={root} className={`hero ${live ? 'is-live' : ''} ${flat ? 'is-flat' : ''} ${ready ? 'is-ready' : ''} ${reduced ? 'is-still' : ''}`} data-section="Naman Verma" data-tone="hero">
      <div className="hero__stage">
        <img className="hero__photo" src="/portraits/studio.webp" width="720" height="900" alt="Naman Verma, seated, in a green overshirt and glasses" fetchpriority="high" />
        {!reduced && (
          <canvas ref={canvas} className="hero__canvas" data-cursor={beat === 0 && held === 0 ? 'Press and hold' : 'none'} aria-hidden="true" onPointerDown={press} onContextMenu={(e) => e.preventDefault()} />
        )}

        <div className="hero__open" inert={beat > 0 ? '' : undefined}>
          <ElasticName lines={['NAMAN', 'VERMA']} load={load} />
          <div className="hero__lede">
            <p>I build backend and AI tools, then test whether they hold up when things go wrong.</p>
            <div className="row">
              <Link to="/#work" className="btn">See the work</Link>
              <a href={profile.cv} target="_blank" rel="noreferrer" className="btn btn--line">Résumé</a>
            </div>
            <ul className="hero__proof">
              <li><Link to="/#open-source"><b>{fixes.length}</b><span>fixes merged into {where}</span></Link></li>
              <li><a href={`${findProject('wirecheck').repo}/pulls?q=is%3Apr`} target="_blank" rel="noreferrer"><b>5</b><span>outside developers have sent changes to wirecheck</span></a></li>
              <li><Link to="/contact"><span>Looking for a paid internship</span></Link></li>
            </ul>
          </div>
          {!reduced && (
            <div className="hero__meter">
              <p aria-live="polite">
                <span>Load <b ref={meter}>0</b>%</span>
                {held > 0 && <Decrypt key={held} text={held === 1 ? 'Came back. It held.' : `Held ${held} times.`} run />}
              </p>
              <button
                type="button"
                onPointerDown={(e) => {
                  const r = canvas.current.getBoundingClientRect();
                  press({ button: e.button, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.3 });
                }}
                onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); holding.current = true; } }}
                onKeyUp={() => { holding.current = false; }}
                onBlur={() => { holding.current = false; }}
                onContextMenu={(e) => e.preventDefault()}
              >
                Press and hold to load me
              </button>
            </div>
          )}
        </div>

        <div className="hero__say">
          <p className={beat >= 1 && beat < 4 ? 'is-on' : ''}><Decrypt text="I build the thing." run={beat === 1} /></p>
          <p className={beat >= 2 && beat < 4 ? 'is-on' : ''}><Decrypt text="Then I load it until something gives." run={beat === 2} /></p>
        </div>

        <div className={`hero__about ${beat === 4 || reduced ? 'is-on' : ''}`} inert={beat === 4 || reduced ? undefined : ''}>
          <h2><Decrypt text="What breaks tells me what to fix next." run={beat === 4} /></h2>
          <p>
            I’m a third-year computer science student. Most of my work checks AI systems: the code agents write, the tools
            they call and the money they spend. Each project on this site says what held and what I haven’t tested yet.
          </p>
          <dl>
            {profile.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <Link to="/about" className="link">More about me</Link>
        </div>
      </div>
    </section>
  );
}
