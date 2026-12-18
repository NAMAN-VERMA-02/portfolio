import { projects } from '../data/projects.js';
import Decrypt from '../components/Decrypt.jsx';
import ProjectList from '../components/ProjectList.jsx';

export default function WorkPage() {
  return (
    <section className="page wrap" data-section="Work">
      <div className="page__head">
        <h1><Decrypt text="Work" /></h1>
        <p>{projects.length} projects. Every page says what held when I tested it, and what I haven’t tested yet.</p>
      </div>
      <ProjectList items={projects} as="h2" />
    </section>
  );
}
