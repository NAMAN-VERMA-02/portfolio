import { useEffect, useRef, useState } from 'react';
import { reduced } from '../lib/motion.js';

const TALL = '(max-aspect-ratio: 4/5)';

// A still life from tools/still. The true ones move once the visitor gets near, on screens where that costs nothing.
export default function Shot({ name, real, kind = real ? 'true' : 'said' }) {
  const film = useRef(null);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const base = `/still/${name}-${kind}`;

  useEffect(() => {
    if (!real || reduced || matchMedia(TALL).matches || navigator.connection?.saveData) return undefined;
    const el = film.current.parentElement;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setNear(true);
      const v = film.current;
      if (e.isIntersecting) v?.play().catch(() => {});
      else v?.pause();
    }, { rootMargin: '30% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [real]);

  return (
    <div className={`shot shot--${kind}`} aria-hidden="true">
      <picture>
        <source media={TALL} srcSet={`${base}-tall.webp`} width="900" height="1500" />
        <img src={`${base}.webp`} width="1920" height="1200" alt="" loading="lazy" decoding="async" draggable="false" />
      </picture>
      {real && <video ref={film} className={playing ? 'is-on' : ''} src={near ? `/still/${name}.mp4` : undefined} muted loop playsInline autoPlay={near} onPlaying={() => setPlaying(true)} />}
    </div>
  );
}
