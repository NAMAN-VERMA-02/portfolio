import { useEffect, useRef } from 'react';
import { Link } from '../router.jsx';
import { clamp, onFrame, reduced, view } from '../lib/motion.js';
import { sectionOf } from '../lib/sections.js';
import { projects } from '../data/projects.js';
import Decrypt from '../components/Decrypt.jsx';
import Wirecheck from './Wirecheck.jsx';
import Capproof from './Capproof.jsx';
import Tokentax from './Tokentax.jsx';
import Mcpfuzz from './Mcpfuzz.jsx';
import Agentreplay from './Agentreplay.jsx';
import Snapfind from './Snapfind.jsx';
import Swarmgrid from './Swarmgrid.jsx';
import JustAPage from './JustAPage.jsx';
import '../styles/worlds.css';

export const demos = { wirecheck: Wirecheck, capproof: Capproof, tokentax: Tokentax, mcpfuzz: Mcpfuzz, agentreplay: Agentreplay, snapfind: Snapfind, swarmgrid: Swarmgrid, 'just-a-page': JustAPage };
export const paint = (p) => ({ '--paper': p.paper, '--ink': p.ink, '--accent': p.accent });

export default function Worlds() {
  const stack = useRef(null);

  // As the next project slides over, the one underneath sinks back.
  useEffect(() => {
    if (reduced) return undefined;
    const worlds = [...stack.current.children];
    const was = worlds.map(() => 0);
    return onFrame(() => {
      const y = view.y, H = innerHeight;
      if (innerWidth < 1000 || H < 720) return;
      worlds.forEach((w, i) => {
        const next = sectionOf(worlds[i + 1]);
        const k = next ? Math.round(clamp((y + H - next.top) / H) * 200) / 200 : 0;
        if (k === was[i]) return;
        was[i] = k;
        w.firstChild.style.transform = k ? `scale(${1 - k * 0.1}) translateY(${k * -5}%)` : '';
        w.firstChild.style.opacity = k === 1 ? 0 : 1 - k * 0.75; // wholly covered: nothing left to draw, but the keyboard can still reach it
      });
    });
  }, []);

  // the wrapper ends the sticky stack, so the last project scrolls away with it
  return <div id="work" className="worlds" ref={stack}>{projects.filter((p) => p.world).map((p) => {
    const Demo = demos[p.slug];
    return (
      <article key={p.slug} className={`world world--${p.slug}`} data-section={p.title} data-tone={p.tone} style={paint(p)}>
        <div className="world__in">
          <div className="world__text">
            <h3><Decrypt text={p.title} data-carry={`${p.slug}-title`} /></h3>
            <p className="world__line">{p.line}</p>
            <dl className="world__proof">
              <div><dt>Held</dt><dd>{p.held[0]}</dd></div>
              <div><dt>Not there yet</dt><dd>{p.open[0]}</dd></div>
            </dl>
            <div className="row">
              <Link to={`/work/${p.slug}`} className="wbtn wbtn--fill">How I built it</Link>
              {p.live && <a className="wbtn" href={p.live} target="_blank" rel="noreferrer">Open it live</a>}
              {p.repo && <a className="wbtn" href={p.repo} target="_blank" rel="noreferrer">Code</a>}
            </div>
          </div>
          <div className="world__demo" data-carry={`${p.slug}-demo`}><Demo wide /></div>
        </div>
      </article>
    );
  })}</div>;
}
