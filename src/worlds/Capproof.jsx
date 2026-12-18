import { useEffect, useState } from 'react';
import { reduced } from '../lib/motion.js';
import { useTilt } from '../lib/useTilt.js';
import { useSeen } from './useSeen.js';

// Real burst run: cap $0.0045, naive gateway billed $0.013536, strict gateway stopped at 90.2%.
const CAP = 0.0045;
export default function Capproof() {
  const [ref, seen] = useSeen(0.5);
  const tilt = useTilt(9);
  const [t, setT] = useState(0);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    if (!seen && !shot) return undefined;
    if (reduced) { setT(1); return undefined; }
    let raf = 0;
    const from = performance.now() + 350;
    const step = (now) => {
      const k = Math.max(0, Math.min(1, (now - from) / 1500));
      setT(1 - (1 - k) ** 4);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, shot]);

  const naive = t * 3.008;
  const strict = Math.min(0.902, t * 3.008);
  return (
    <div ref={ref} className="cp">
      <div ref={tilt} className={`cp__paper ${t === 1 ? 'is-done' : ''}`}>
        <dl className="cp__bill">
          <div><dt>Cap</dt><dd>$0.0045</dd></div>
          <div><dt>Billed</dt><dd className={naive > 1 ? 'is-over' : ''}>${(naive * CAP).toFixed(6)}</dd></div>
        </dl>
        <div className="cp__bars">
          <div className="cp__row">
            <p>Naive gateway <span>counts spend after each response</span></p>
            <div className="cp__track"><i style={{ '--v': naive }} className="cp__naive" /></div>
            <strong className="cp__over">{(naive * 100).toFixed(1)}% of the cap</strong>
            <span className="cp__stamp" aria-hidden={t < 1}>Breached</span>
          </div>
          <div className="cp__row">
            <p>Strict gateway <span>reserves the worst case first</span></p>
            <div className="cp__track"><i style={{ '--v': strict }} className="cp__strict" /><b>the cap</b></div>
            <strong className="cp__under">{(strict * 100).toFixed(1)}%, then 21 calls refused</strong>
            <span className="cp__stamp cp__stamp--ok" aria-hidden={t < 1}>Held</span>
          </div>
        </div>
        <button type="button" className="wbtn" onClick={() => { setT(0); setShot(shot + 1); }}>Fire 30 calls at once</button>
      </div>
    </div>
  );
}
