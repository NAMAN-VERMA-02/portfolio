import { projects } from '../data/projects.js';
import Decrypt from '../components/Decrypt.jsx';
import Bands from '../components/Bands.jsx';

export default function WorkPage() {
  return (
    <section className="page page--work" data-section="Work">
      <div className="page__head wrap">
        <h1><Decrypt text="Work" /></h1>
        <p>{projects.length} projects. Every page says what held when I tested it, and what I haven’t tested yet.</p>
      </div>
      <Bands items={projects} as="h2" />
    </section>
  );
}
