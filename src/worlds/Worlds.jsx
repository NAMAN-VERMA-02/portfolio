import { Link } from '../router.jsx';
import { projects } from '../data/projects.js';
import Decrypt from '../components/Decrypt.jsx';
import Wirecheck from './Wirecheck.jsx';
import Capproof from './Capproof.jsx';
import Tokentax from './Tokentax.jsx';
import Mcpfuzz from './Mcpfuzz.jsx';
import Agentreplay from './Agentreplay.jsx';
import Snapfind from './Snapfind.jsx';
import Swarmgrid from './Swarmgrid.jsx';
import '../styles/worlds.css';

export const demos = { wirecheck: Wirecheck, capproof: Capproof, tokentax: Tokentax, mcpfuzz: Mcpfuzz, agentreplay: Agentreplay, snapfind: Snapfind, swarmgrid: Swarmgrid };
export const paint = (p) => ({ '--paper': p.paper, '--ink': p.ink, '--accent': p.accent });

export default function Worlds() {
  // the wrapper ends the sticky stack, so the last project scrolls away with it
  return <div className="worlds">{projects.filter((p) => p.world).map((p) => {
    const Demo = demos[p.slug];
    return (
      <article key={p.slug} className={`world world--${p.slug}`} data-section={p.title} data-tone={p.tone} style={paint(p)}>
        <div className="world__in">
          <div className="world__text">
            <h3><Decrypt text={p.title} /></h3>
            <p className="world__line">{p.line}</p>
            <dl className="world__proof">
              <div><dt>Held</dt><dd>{p.held[0]}</dd></div>
              <div><dt>Not there yet</dt><dd>{p.open[0]}</dd></div>
            </dl>
            <div className="row">
              <Link to={`/work/${p.slug}`} className="wbtn wbtn--fill">How I built it</Link>
              {p.live && <a className="wbtn" href={p.live} target="_blank" rel="noreferrer">Open it live</a>}
              <a className="wbtn" href={p.repo} target="_blank" rel="noreferrer">Code</a>
            </div>
          </div>
          <div className="world__demo"><Demo /></div>
        </div>
      </article>
    );
  })}</div>;
}
