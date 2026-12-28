import { useCallback, useState } from 'react';
import { ask, lies } from '../data/lies.js';
import { profile } from '../data/profile.js';
import { projects } from '../data/projects.js';
import { finePointer, scrollTo } from '../lib/motion.js';
import { Link } from '../router.jsx';
import Gallery from '../components/Gallery.jsx';
import Lie from '../components/Lie.jsx';
import Shot from '../components/Shot.jsx';
import '../styles/lies.css';

// Abhed first: it is about AI agents too. public/still/frames.webp holds their pictures in this order.
const rest = projects.filter((p) => !lies.some((l) => l.slug === p.slug)).sort((a, b) => (b.slug === 'abhed') - (a.slug === 'abhed'));
const count = ['none', 'one', 'two', 'three', 'four', 'all five'];

export default function HomePage() {
  const [found, setFound] = useState({}); // id: 'you' or 'page'
  const find = useCallback((id, by) => setFound((f) => (f[id] ? f : { ...f, [id]: by })), []);
  const tellAll = () => {
    setFound((f) => ({ ...f, ...Object.fromEntries(lies.map((l) => [l.id, f[l.id] || 'page'])) }));
    scrollTo(document.getElementById('hall'));
  };
  const yours = lies.filter((l) => found[l.id] === 'you').length;
  const face = <img className="lie__face" src="/images/naman-cut.webp" width="1199" height="1312" alt="" fetchpriority="high" draggable="false" />;
  const pictures = (l) => (l.shot ? { said: <Shot name={l.shot} kind={l.before ? 'now' : 'said'} />, then: l.before && <Shot name={l.shot} />, truth: <Shot name={l.shot} real /> } : { face: true, said: face, truth: face });
  const mail = `mailto:${profile.email}?subject=${encodeURIComponent(yours ? `Internship or job (I caught ${count[yours]} of your five lies)`.replace('all five of your five', 'all five of your') : 'Internship or job')}`;

  return (
    <>
      <h1 className="sr-only">Naman Verma, a computer science student who builds tools that check AI agents</h1>
      <div className="lies">
        {lies.map((l, i) => (
          <Lie key={l.id} lie={l} no={i + 1} of={lies.length} found={found[l.id]} onFind={find} {...pictures(l)}>
            {i === 0 && (
              <div className="lie__intro" onClick={(e) => e.stopPropagation()}>
                <p>{found[l.id] ? l.why : `Five things here are false. ${finePointer ? 'Look through the glass, then click.' : 'Tap what you don’t believe.'}`}</p>
                <p className="lie__task">I build tools that catch AI agents’ mistakes. Third-year student, looking for a paid internship.</p>
                <div className="row">
                  <a className="lie__btn" href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
                  <button type="button" className="lie__link" onClick={tellAll}>{found[l.id] ? 'Skip to the tools' : 'Just show me the truth'}</button>
                </div>
              </div>
            )}
          </Lie>
        ))}
      </div>

      <Gallery lies={lies} rest={rest} title={`${yours ? `You caught ${count[yours]}. ` : ''}I made all five up. These four tools catch the real ones.`} />

      <Lie lie={ask} found={found[ask.id]} onFind={find} {...pictures(ask)}>
        <div className="lie__intro" onClick={(e) => { if (!e.target.closest('[data-check]')) e.stopPropagation(); }}>
          {found[ask.id] ? <p>{found[ask.id] === 'you' ? 'You checked it yourself. ' : ''}Email is the fastest way to reach me.</p> : <p><button type="button" className="lie__link" data-check>Check this one too</button></p>}
          <p className="lie__task">Third-year computer science student at KIET, graduating in 2028. Looking for a paid internship or a job in software or AI engineering.</p>
          <div className="row">
            <a className="lie__btn" href={mail}>Email me</a>
            <a className="lie__link" href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
            <Link className="lie__link" to="/contact">Use the form</Link>
          </div>
        </div>
      </Lie>
    </>
  );
}
