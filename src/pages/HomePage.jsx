import { useCallback, useState } from 'react';
import { lies } from '../data/lies.js';
import { profile } from '../data/profile.js';
import { projects } from '../data/projects.js';
import { finePointer, scrollTo } from '../lib/motion.js';
import { Link } from '../router.jsx';
import Bands from '../components/Bands.jsx';
import ContactCta from '../components/ContactCta.jsx';
import Gallery from '../components/Gallery.jsx';
import Lie from '../components/Lie.jsx';
import OpenSource from '../components/OpenSource.jsx';
import Shot from '../components/Shot.jsx';
import '../styles/lies.css';

const rest = projects.filter((p) => !lies.some((l) => l.slug === p.slug));
const score = ['', 'You caught one. These four tools catch the rest.', 'You caught two. These four tools catch the rest.', 'You caught three of five. Meet the tools.', 'You caught four of five. Meet the tools.', 'You caught all five. Meet the tools.'];

export default function HomePage() {
  const [found, setFound] = useState({}); // id: 'you' or 'page'
  const find = useCallback((id, by) => setFound((f) => (f[id] ? f : { ...f, [id]: by })), []);
  const tellAll = () => {
    setFound((f) => Object.fromEntries(lies.map((l) => [l.id, f[l.id] || 'page'])));
    scrollTo(document.getElementById('hall'));
  };
  const yours = Object.values(found).filter((by) => by === 'you').length;
  const left = lies.length - Object.keys(found).length;
  const face = <img className="lie__face" src="/images/naman-cut.webp" width="1199" height="1312" alt="" fetchpriority="high" draggable="false" />;

  return (
    <>
      <h1 className="sr-only">Naman Verma, a computer science student who builds tools that check AI agents</h1>
      <div className="lies">
        {lies.map((l, i) => (
          <Lie key={l.id} lie={l} no={i + 1} of={lies.length} first={i === 0} found={found[l.id]} onFind={find} said={i ? <Shot name={l.shot} /> : face} truth={i ? <Shot name={l.shot} real /> : face}>
            {i === 0 && (
              <div className="lie__intro" onClick={(e) => e.stopPropagation()}>
                <p>{found[l.id] ? l.why : `Five things here are false. ${finePointer ? 'Look through the glass, then click.' : 'Tap what you don’t believe.'}`}</p>
                <p className="lie__task">I build tools that catch AI agents’ mistakes. Third-year student, looking for a paid internship.</p>
                <div className="row">
                  <a className="lie__btn" href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
                  {left > 0 && <button type="button" className="lie__link" onClick={tellAll}>Just show me the truth</button>}
                </div>
              </div>
            )}
          </Lie>
        ))}
      </div>

      <Gallery lies={lies} title={score[yours] || 'These four tools caught them.'} />
      <p className="moral wrap">I made up those five lies. AI agents tell real ones every day, and sound just as sure. I build the tools that catch them. <Link to="/film">There is a short film about it too.</Link></p>

      <section className="more" data-section="More work">
        <div className="more__head wrap">
          <h2>More work</h2>
          <Link to="/work" className="link">All {projects.length} projects</Link>
        </div>
        <Bands items={rest} />
      </section>
      <OpenSource />
      <ContactCta />
    </>
  );
}
