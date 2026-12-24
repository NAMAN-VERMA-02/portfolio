import { Suspense } from 'react';
import { projects } from '../data/projects.js';
import { fresh } from '../lib/fresh.js';
import { Link } from '../router.jsx';
import Decrypt from '../components/Decrypt.jsx';
import Story from '../components/Story.jsx';
import { demos, paint } from '../worlds/Worlds.jsx';
import '../styles/case.css';

// These five have no section on the home page, so their demos load only here.
const more = {
  slotwise: fresh(() => import('../worlds/Slotwise.jsx')),
  loadwise: fresh(() => import('../worlds/Loadwise.jsx')),
  tabletap: fresh(() => import('../worlds/Tabletap.jsx')),
  setu: fresh(() => import('../worlds/Setu.jsx')),
  abhed: fresh(() => import('../worlds/Abhed.jsx')),
};

export default function ProjectPage({ project: p }) {
  const Demo = demos[p.slug] || more[p.slug];
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <article className={`case world--${p.slug}`} data-section={p.title} data-tone={p.tone} style={paint(p)}>
      <header className="case__head wrap">
        <h1><Decrypt text={p.title} data-carry={`${p.slug}-title`} /></h1>
        <div className="case__lead">
          <p className="case__line">{p.line}</p>
          <div className="case__intro">
            <p>{p.intro}</p>
            <div className="row">
              {p.live && <a className="wbtn wbtn--fill" href={p.live} target="_blank" rel="noreferrer">Open it live</a>}
              {p.repo && <a className={`wbtn ${p.live ? '' : 'wbtn--fill'}`} href={p.repo} target="_blank" rel="noreferrer">Code on GitHub</a>}
            </div>
          </div>
          <dl className="case__facts">
            <div><dt>Kind</dt><dd>{p.kind}</dd></div>
            <div><dt>Date</dt><dd>{p.date}</dd></div>
            <div><dt>Made with</dt><dd>{p.tech.join(', ')}</dd></div>
          </dl>
        </div>
      </header>
      <div className="case__demo wrap"><div className="case__rise" data-carry={`${p.slug}-demo`}><Suspense fallback={<div className="case__wait" />}><Demo /></Suspense></div></div>
      <Story project={p} />
      <Link to={`/work/${next.slug}`} className={`case__next world--${next.slug}`} style={paint(next)}>
        <span className="wrap"><span>Next project</span><Decrypt text={next.title} data-carry={`${next.slug}-title`} /></span>
      </Link>
    </article>
  );
}
