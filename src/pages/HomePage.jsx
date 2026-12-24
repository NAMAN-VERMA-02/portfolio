import { projects } from '../data/projects.js';
import { Link } from '../router.jsx';
import Decrypt from '../components/Decrypt.jsx';
import Hero from '../components/Hero.jsx';
import Filmstrip from '../components/Filmstrip.jsx';
import OpenSource from '../components/OpenSource.jsx';
import Press from '../components/Press.jsx';
import Bands from '../components/Bands.jsx';
import ContactCta from '../components/ContactCta.jsx';
import Inside from '../components/Inside.jsx';
import Worlds from '../worlds/Worlds.jsx';

const rest = projects.filter((p) => !p.world);

export default function HomePage() {
  return (
    <>
      <Hero />
      <Press />
      <Inside />
      <Worlds />
      <section className="more" data-section="More work">
        <div className="more__head wrap">
          <h2><Decrypt text="More work" /></h2>
          <Link to="/work" className="link">All {projects.length} projects</Link>
        </div>
        <Bands items={rest} />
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
