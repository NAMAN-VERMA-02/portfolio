import { Link } from '../router.jsx';
import { profile } from '../data/profile.js';
import Decrypt from './Decrypt.jsx';
import LetterStage from './LetterStage.jsx';

export default function ContactCta() {
  return (
    <section className="cta wrap" data-section="Contact">
      <div className="cta__text">
        <h2><Decrypt text="Have something that needs to hold?" /></h2>
        <p>I’m looking for a paid internship in software or AI engineering. Email is the fastest way to reach me.</p>
        <div className="row">
          <a className="btn" href={`mailto:${profile.email}`}>Email me</a>
          <Link className="btn btn--line" to="/contact">Use the form</Link>
        </div>
        <p className="cta__na">The letter is <span lang="hi">न</span>, the first in my name. <span lang="hi">नमन</span> means a respectful bow.</p>
      </div>
      <LetterStage />
    </section>
  );
}
