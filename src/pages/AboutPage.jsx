import { profile, skills } from '../data/profile.js';
import { Link } from '../router.jsx';
import Decrypt from '../components/Decrypt.jsx';
import Filmstrip from '../components/Filmstrip.jsx';
import Journey from '../components/Journey.jsx';
import Portraits from '../components/Portraits.jsx';
import ContactCta from '../components/ContactCta.jsx';

export default function AboutPage() {
  return (
    <>
      <section className="page about wrap" data-section="About">
        <div className="about__text">
          <h1><Decrypt text="I trust software after I’ve tried to break it" /></h1>
          <p>
            I’m Naman, a third-year computer science student at KIET in Ghaziabad. I work mostly on backend tools and the
            systems around AI models: gateways, agents, tokenizers and the protocols that connect them.
          </p>
          <p>
            I like problems where somebody says “it works” and nobody has checked. I also fix bugs in open source
            libraries, lately in scientific Python, where a wrong sign can sit unnoticed for a long time.
          </p>
          <dl className="facts">{profile.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="row">
            <a className="btn" href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
            <a className="btn btn--line" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <Portraits />
      </section>
      <section className="wrap path" id="journey" data-section="How I got here">
        <h2><Decrypt text="How I got here" /></h2>
        <Journey />
      </section>
      <section className="wrap kit" data-section="What I work with">
        <h2><Decrypt text="What I work with" /></h2>
        <dl>{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v.split(', ').map((s, i) => <span key={s} style={{ '--i': i }}>{s}</span>)}</dd></div>)}</dl>
      </section>
      <section className="photos" data-section="Photos"><h2 className="wrap"><Decrypt text="Away from the keyboard" /></h2><Filmstrip /><p className="wrap"><Link to="/codex" className="link">Three days at the CodeX 3.0 hackathon</Link></p></section>
      <ContactCta />
    </>
  );
}
