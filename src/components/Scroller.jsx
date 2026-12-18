import { useEffect, useRef, useState } from 'react';
import { clamp, damp, finePointer, onFrame, scrollTo } from '../lib/motion.js';
import Decrypt from './Decrypt.jsx';

// The page's own scrollbar: one tick per section, a handle that stretches with speed. Drag it or click a tick.
// Keyboard, wheel and touch scrolling stay native, so this is hidden from assistive tech.
export default function Scroller({ path }) {
  const rail = useRef(null);
  const thumb = useRef(null);
  const [stops, setStops] = useState([]);
  const [now, setNow] = useState(0);
  const [drag, setDrag] = useState(false);
  const geo = useRef([]);

  useEffect(() => {
    if (!finePointer) return undefined;
    const measure = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const list = max < 200 ? [] : [...document.querySelectorAll('[data-section]')].map((el) => {
        let top = 0;
        for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
        return { name: el.dataset.section, at: clamp(top / max), top };
      });
      geo.current = list;
      setStops((old) => (JSON.stringify(old) === JSON.stringify(list) ? old : list));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    let last = scrollY, stretch = 0;
    const off = onFrame((_, dt) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      stretch = damp(stretch, Math.min(3.2, Math.abs(scrollY - last) / 26), 9, dt);
      last = scrollY;
      if (thumb.current) thumb.current.style.transform = `translateY(${p * (rail.current.clientHeight - 34)}px) scaleY(${1 + stretch})`;
      let i = 0;
      geo.current.forEach((s, k) => { if (scrollY + innerHeight * 0.4 >= s.top) i = k; });
      setNow(i);
    });
    return () => {
      ro.disconnect();
      off();
    };
  }, [path]);

  if (!finePointer || !stops.length) return null;
  const seek = (e) => {
    const r = rail.current.getBoundingClientRect();
    scrollTo(clamp((e.clientY - r.top - 17) / (r.height - 34)) * (document.documentElement.scrollHeight - innerHeight), true);
  };
  return (
    <div className={`scroller ${drag ? 'is-drag' : ''}`} aria-hidden="true">
      <div
        ref={rail}
        className="scroller__rail"
        data-cursor={drag ? '' : 'Drag'}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); seek(e); }}
        onPointerMove={(e) => drag && seek(e)}
        onPointerUp={() => setDrag(false)}
        onPointerCancel={() => setDrag(false)}
      >
        {stops.map((s, i) => <i key={s.name} className={i === now ? 'is-now' : ''} style={{ top: `calc(17px + ${s.at} * (100% - 34px))` }} />)}
        <b ref={thumb} />
      </div>
      <div className="scroller__name"><Decrypt key={stops[now]?.name} text={stops[now]?.name || ''} run /></div>
    </div>
  );
}
