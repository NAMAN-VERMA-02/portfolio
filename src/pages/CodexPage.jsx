import { codex } from '../data/codex.js';
import { Link } from '../router.jsx';
import Decrypt from '../components/Decrypt.jsx';

export default function CodexPage() {
  const [stage, team, venue] = codex.photos;
  return (
    <article className="page codex">
      <header className="codex__head wrap">
        <div>
          <h1><Decrypt text="Three days at CodeX 3.0" /></h1>
          <p>{codex.intro}</p>
          <dl className="facts">
            <div><dt>Where</dt><dd>{codex.where}</dd></div>
            <div><dt>When</dt><dd>{codex.when}</dd></div>
            <div><dt>Problem</dt><dd>AI agent governance and human accountability</dd></div>
          </dl>
        </div>
        <img src={stage.src} alt={stage.alt} width="1200" height="1600" fetchpriority="high" />
      </header>
      <ol className="codex__days wrap">{codex.timeline.map((d) => <li key={d.day}><h2>{d.day.replace('Day 0', 'Day ')}</h2><h3>{d.title}</h3><p>{d.text}</p></li>)}</ol>
      <div className="codex__pair wrap">
        {[team, venue].map((p) => <figure key={p.src}><img src={p.src} alt={p.alt} loading="lazy" /><figcaption>{p.caption}</figcaption></figure>)}
      </div>
      <p className="wrap codex__end"><Link to="/work/abhed" className="btn">See what we built</Link></p>
    </article>
  );
}
