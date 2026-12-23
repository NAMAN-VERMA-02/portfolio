import { Suspense } from 'react';
import { codex } from '../data/codex.js';
import { findProject } from '../data/projects.js';
import { fresh } from '../lib/fresh.js';
import { Link } from '../router.jsx';
import { paint } from '../worlds/Worlds.jsx';
import Decrypt from '../components/Decrypt.jsx';

const Abhed = fresh(() => import('../worlds/Abhed.jsx'));
const Photo = ({ p }) => <figure><img src={p.src} width={p.w} height={p.h} alt={p.alt} loading="lazy" /><figcaption>{p.caption}</figcaption></figure>;

export default function CodexPage() {
  const [stage, team, venue] = codex.photos;
  const abhed = findProject('abhed');
  // day one: checking in. Day two: the thing itself. Day three: the people it was shown to.
  const shown = [<Photo p={venue} />, <Suspense fallback={<div className="case__wait" />}><Abhed /></Suspense>, <Photo p={team} />];
  return (
    <article className="codex">
      <header className="codex__head" data-section="CodeX 3.0">
        <img src={stage.src} srcSet={`${stage.src.replace('.webp', '-800.webp')} 800w, ${stage.src} 1200w`} sizes="(max-width: 900px) 100vw, 52vw" alt={stage.alt} width={stage.w} height={stage.h} fetchpriority="high" />
        <div className="wrap">
          <h1><Decrypt text="Three days at CodeX 3.0" /></h1>
          <p>{codex.intro}</p>
          <dl className="facts">
            <div><dt>Where</dt><dd>{codex.where}</dd></div>
            <div><dt>When</dt><dd>{codex.when}</dd></div>
            <div><dt>Problem</dt><dd>AI agent governance and human accountability</dd></div>
          </dl>
        </div>
      </header>
      {codex.timeline.map((d, i) => (
        <section key={d.day} className={`day day--${i + 1}`} data-section={`Day ${i + 1}`} data-tone={i === 1 ? 'dark' : undefined} style={i === 1 ? { ...paint(abhed), '--top': abhed.paper } : undefined}>
          <div className="wrap">
            <div className="day__text">
              <h2>Day <b>{i + 1}</b></h2>
              <h3>{d.title}</h3>
              <p>{d.text}</p>
              {i === 1 && <Link to="/work/abhed" className="wbtn">How we built it</Link>}
              {i === 2 && <Link to="/work/abhed" className="btn">See what we built</Link>}
            </div>
            <div className="day__show">{shown[i]}</div>
          </div>
        </section>
      ))}
    </article>
  );
}
