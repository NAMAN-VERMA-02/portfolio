import { profile } from '../data/profile.js';
import Decrypt from '../components/Decrypt.jsx';
import ContactForm from '../components/ContactForm.jsx';
import LetterStage from '../components/LetterStage.jsx';

export default function ContactPage() {
  return (
    <section className="page contact wrap">
      <div className="contact__text">
        <h1><Decrypt text="Tell me what needs to hold" /></h1>
        <p>An internship, a bug in one of my projects, or a system you’d like somebody to break.</p>
        <ul className="contact__links">
          <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
          <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub</a></li>
        </ul>
        <LetterStage />
      </div>
      <ContactForm />
    </section>
  );
}
