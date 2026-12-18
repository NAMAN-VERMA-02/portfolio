import { projects } from '../data/projects.js';
import { Link } from '../router.jsx';
import Decrypt from '../components/Decrypt.jsx';
import { demos, paint } from '../worlds/Worlds.jsx';

const Points = ({ title, items }) => <section><h2>{title}</h2><ul>{items.map((b) => <li key={b}>{b}</li>)}</ul></section>;

export default function ProjectPage({ project: p }) {
  const Demo = demos[p.slug];
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <article className={`case world--${p.slug}`} data-tone={p.tone} style={paint(p)}>
      <header className="case__head wrap">
        <h1><Decrypt text={p.title} /></h1>
        <p className="case__line">{p.line}</p>
        <div className="case__meta">
          <div>
            <p>{p.intro}</p>
            <div className="row">
              {p.live && <a className="wbtn wbtn--fill" href={p.live} target="_blank" rel="noreferrer">Open it live</a>}
              <a className={`wbtn ${p.live ? '' : 'wbtn--fill'}`} href={p.repo} target="_blank" rel="noreferrer">Code on GitHub</a>
            </div>
          </div>
          <dl>
            <div><dt>Kind</dt><dd>{p.kind}</dd></div>
            <div><dt>Date</dt><dd>{p.date}</dd></div>
            <div><dt>Made with</dt><dd>{p.tech.join(', ')}</dd></div>
          </dl>
        </div>
      </header>
      <div className="case__demo wrap">{Demo ? <Demo /> : <img src={p.image} alt={p.slug === 'abhed' ? 'Naman on the CodeX 3.0 stage, where Abhed was shown' : `${p.title} running`} />}</div>
      <div className="case__body wrap">
        <section><h2>The problem</h2><p>{p.why}</p></section>
        <Points title="What I built" items={p.built} />
        <Points title="What held" items={p.held} />
        <Points title="Not tested or not there yet" items={p.open} />
      </div>
      <Link to={`/work/${next.slug}`} className="case__next" style={paint(next)}>
        <span className="wrap"><span>Next project</span><Decrypt text={next.title} hover /></span>
      </Link>
    </article>
  );
}
