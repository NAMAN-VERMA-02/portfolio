import { useEffect, useState } from 'react';
import { reduced } from '../lib/motion.js';
import { stageReady } from '../lib/ready.js';
import Decrypt from './Decrypt.jsx';
import Fiducial from './Fiducial.jsx';

// Covers the portrait while it loads. Once per tab, home page only, and never longer than 2.6 s.
export default function Loader() {
  const [phase, setPhase] = useState(() => {
    try {
      if (reduced || location.pathname !== '/' || sessionStorage.getItem('nv-seen')) return 'gone';
    } catch {
      return 'gone';
    }
    return 'on';
  });

  useEffect(() => {
    if (phase !== 'on') return undefined;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let live = true;
    Promise.race([Promise.all([stageReady, wait(1250)]), wait(2600)]).then(async () => {
      if (!live) return;
      try { sessionStorage.setItem('nv-seen', '1'); } catch { /* shows again next time */ }
      setPhase('out');
      await wait(950);
      setPhase('gone');
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'gone') return null;
  return (
    <div className={`loader is-${phase}`} aria-hidden="true">
      <Fiducial />
      <p><Decrypt text="Naman Verma" run delay={350} /></p>
    </div>
  );
}
