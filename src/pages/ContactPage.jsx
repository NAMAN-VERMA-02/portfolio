import { useRef } from 'react';
import Decrypt from '../components/Decrypt.jsx';
import ContactForm from '../components/ContactForm.jsx';
import LetterStage from '../components/LetterStage.jsx';

export default function ContactPage() {
  const push = useRef(null); // every key you type lands on the letter
  return (
    <section className="page contact wrap" data-section="Contact">
      <h1><Decrypt text="Tell me what needs to hold" /></h1>
      <LetterStage push={push} />
      <div className="contact__form">
        <p>An internship, a bug in one of my projects, or a system you’d like somebody to break.</p>
        <ContactForm push={push} />
      </div>
    </section>
  );
}
