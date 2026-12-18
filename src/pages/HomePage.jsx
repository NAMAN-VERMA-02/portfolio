import { projects } from '../data/projects.js';
import { Link } from '../router.jsx';
import Decrypt from '../components/Decrypt.jsx';
import Hero from '../components/Hero.jsx';
import Filmstrip from '../components/Filmstrip.jsx';
import OpenSource from '../components/OpenSource.jsx';
import ProjectList from '../components/ProjectList.jsx';
import ContactCta from '../components/ContactCta.jsx';
import Worlds from '../worlds/Worlds.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <section id="work" className="intro wrap" data-section="Work">
        <h2><Decrypt text="Seven projects you can try right here" /></h2>
        <p>The figures in each demo come from a real run of that project. Press things.</p>
      </section>
      <Worlds />
      <section className="more wrap" data-section="More work">
        <h2><Decrypt text="More work" /></h2>
        <ProjectList items={projects.filter((p) => !p.world)} />
        <Link to="/work" className="link">All {projects.length} projects</Link>
      </section>
      <OpenSource />
      <section className="photos" data-section="Photos">
        <h2 className="wrap"><Decrypt text="Away from the keyboard" /></h2>
        <Filmstrip />
        <p className="wrap"><Link to="/codex" className="link">The CodeX 3.0 story</Link></p>
      </section>
      <ContactCta />
    </>
  );
}
