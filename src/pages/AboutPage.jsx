import { profile, skills } from '../data/profile.js';
import { journey } from '../data/journey.js';
import Decrypt from '../components/Decrypt.jsx';
import Filmstrip from '../components/Filmstrip.jsx';
import ContactCta from '../components/ContactCta.jsx';

export default function AboutPage() {
  return (
    <>
      <section className="page about wrap">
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
        <img className="about__photo" src="/portraits/event.webp" width="720" height="900" alt="Naman in a navy shirt with a purple lanyard and a teal backpack" />
      </section>
      <section className="wrap split" id="journey">
        <h2><Decrypt text="How I got here" /></h2>
        <ol className="journey">{journey.map(([when, what, text]) => <li key={what}><time>{when}</time><div><h3>{what}</h3><p>{text}</p></div></li>)}</ol>
      </section>
      <section className="wrap split">
        <h2><Decrypt text="What I work with" /></h2>
        <dl className="facts">{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      <section className="photos"><Filmstrip /></section>
      <ContactCta />
    </>
  );
}
