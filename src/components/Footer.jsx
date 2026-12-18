import { profile } from '../data/profile.js';

export default function Footer() {
  return (
    <footer className="foot wrap">
      <p>Naman Verma, {new Date().getFullYear()}</p>
      <nav aria-label="Elsewhere">
        <a href={`mailto:${profile.email}`}>Email</a>
        <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a href={profile.cv} target="_blank" rel="noreferrer">Résumé</a>
      </nav>
    </footer>
  );
}
