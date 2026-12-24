import { useEffect, useRef } from 'react';
import { journey } from '../data/journey.js';
import { clamp, onFrame, reduced } from '../lib/motion.js';

// The years as a crack that runs down the page as far as you have read. Each step breaks off to its own side.
const JAG = Array.from({ length: 41 }, (_, i) => [50 + (i === 0 || i === 40 ? 0 : Math.sin(i * 12.9898) * 9 + Math.sin(i * 4.1) * 5), i * 2.5]);
const LINE = `M${JAG.map(([x, y]) => `${x.toFixed(1)} ${y}`).join('L')}`;

export default function Journey() {
  const box = useRef(null);
  useEffect(() => {
    if (reduced) return undefined;
    const items = [...box.current.querySelectorAll('li')];
    let was = -1;
    return onFrame(() => {
      const r = box.current.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) return;
      const k = Math.round(clamp((innerHeight * 0.62 - r.top) / r.height) * 500) / 500;
      if (k === was) return;
      was = k;
      box.current.style.setProperty('--far', k);
      items.forEach((li) => li.classList.toggle('is-on', li.offsetTop + 40 < k * r.height));
    });
  }, []);
  return (
    <div ref={box} className={`journey ${reduced ? 'is-still' : ''}`}>
      {[0, 1].map((n) => <svg key={n} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={LINE} /></svg>)}
      <i className="journey__tip" aria-hidden="true" />
      <ol>{journey.map(([when, what, text]) => <li key={what}><time>{when}</time><h3>{what}</h3><p>{text}</p></li>)}</ol>
    </div>
  );
}
