import { useEffect, useState } from 'react';
import { clamp } from '../lib/motion.js';

const faces = [
  ['event', 'Naman in a navy shirt with a purple lanyard and a teal backpack'],
  ['studio', 'Naman seated in a green overshirt and glasses'],
  ['dp', 'Naman in glasses, a white shirt and a dark jacket'],
  ['campus', 'Naman in glasses, a blue overshirt and a purple KIET lanyard'],
];

// Four cut-outs in one place. Moving across them turns from one to the next; a tap or a key does the same.
export default function Portraits() {
  const [at, setAt] = useState(0);
  const [all, setAll] = useState(false);
  useEffect(() => { // the other three wait for the page to finish
    const id = (window.requestIdleCallback || setTimeout)(() => setAll(true), { timeout: 2500 });
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, []);
  return (
    <button
      type="button"
      className="faces"
      data-cursor="Move across"
      aria-label={`${faces[at][1]}. Show another photo`}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        setAt(clamp(Math.floor(((e.clientX - r.left) / r.width) * 4), 0, 3));
      }}
      onClick={(e) => { if (!e.detail || !matchMedia('(hover: hover)').matches) setAt((at + 1) % 4); }}
    >
      {faces.map(([f], i) => (i === 0 || all) && <img key={f} src={`/portraits/${f}.webp`} width="720" height="900" alt="" className={i === at ? 'is-on' : ''} fetchpriority={i ? undefined : 'high'} />)}
      <span aria-hidden="true">{faces.map(([f], i) => <i key={f} className={i === at ? 'is-on' : ''} />)}</span>
    </button>
  );
}
