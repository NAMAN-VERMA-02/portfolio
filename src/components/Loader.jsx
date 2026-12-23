import { useLayoutEffect, useRef, useState } from 'react';
import { reduced } from '../lib/motion.js';
import { setIntro, stageReady } from '../lib/ready.js';
import Decrypt from './Decrypt.jsx';
import Wheel from './Wheel.jsx';

// Covers the page while the portrait loads, then its wheel rolls to the edge and becomes the scroller.
// Once per tab, home page only, gone 3.5 s after the page was opened, and never in front of a link to a section.
function first() {
  try {
    return !(reduced || performance.now() > 3000 || location.pathname !== '/' || location.hash || sessionStorage.getItem('nv-seen'));
  } catch {
    return false;
  }
}

export default function Loader() {
  const wheel = useRef(null);
  const [phase, setPhase] = useState(() => {
    const on = first();
    setIntro(on);
    document.documentElement.classList.toggle('is-intro', on);
    return on ? 'on' : 'gone';
  });

  useLayoutEffect(() => {
    if (phase !== 'on') return undefined;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let live = true;
    Promise.race([Promise.all([stageReady, wait(1300)]), wait(3500 - performance.now())]).then(async () => {
      if (!live) return;
      try { sessionStorage.setItem('nv-seen', '1'); } catch { /* shows again next time */ }
      const dock = document.querySelector('.roller').getBoundingClientRect();
      const now = wheel.current.getBoundingClientRect();
      // rolls there in whole turns, so it arrives upright, the way the scroller stands at the top
      const x = dock.left + dock.width / 2 - now.left - now.width / 2, y = dock.top + dock.height / 2 - now.top - now.height / 2;
      wheel.current.animate(
        [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(${dock.width / now.width}) rotate(${Math.round((x / (now.width / 2)) * 0.159) * 360}deg)` }],
        { duration: 1150, easing: 'cubic-bezier(.6, 0, .15, 1)', fill: 'forwards' },
      );
      setPhase('out');
      setIntro(false);
      await wait(1170);
      document.documentElement.classList.remove('is-intro');
      setPhase('gone');
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'gone') return null;
  return (
    <div className={`loader is-${phase}`} aria-hidden="true">
      <div className="loader__cover" />
      <p><Decrypt text="Naman Verma" run delay={300} /></p>
      <div ref={wheel} className="loader__wheel"><Wheel /></div>
    </div>
  );
}
