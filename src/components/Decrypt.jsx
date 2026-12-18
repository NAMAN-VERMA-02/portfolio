import { useEffect, useRef } from 'react';
import { reduced } from '../lib/motion.js';

const POOL = 'कखगघचछजझटडतथदधनपफबभमयरलवशषसह';
const pick = () => POOL[(Math.random() * POOL.length) | 0];

// Text that decrypts out of Devanagari into English. Every character keeps its final
// width while it scrambles, so nothing on the page moves.
export default function Decrypt({ text, as: Tag = 'span', className = '', hover = false, delay = 0, run }) {
  const ref = useRef(null);
  const job = useRef(0);

  const play = (wait = 0) => {
    if (reduced || !ref.current) return;
    cancelAnimationFrame(job.current);
    const chars = [...ref.current.querySelectorAll('.ch')];
    const step = Math.min(34, 900 / chars.length);
    const start = performance.now() + wait;
    const ends = chars.map((_, i) => 160 + i * step + Math.random() * 220);
    let drawn = 0;
    const frame = (t) => {
      const e = t - start;
      const swap = t - drawn > 55;
      if (swap) drawn = t;
      let open = false;
      chars.forEach((c, i) => {
        const on = e < ends[i];
        if (on) open = true;
        if (on && (swap || !c.dataset.g)) c.dataset.g = pick();
        c.classList.toggle('is-x', on);
      });
      if (open) job.current = requestAnimationFrame(frame);
    };
    frame(performance.now());
  };

  useEffect(() => {
    if (run === false) return undefined;
    if (run === true) {
      play(delay);
      return () => cancelAnimationFrame(job.current);
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      play(delay);
      io.disconnect();
    }, { threshold: 0.2 });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(job.current);
      ref.current?.querySelectorAll('.is-x').forEach((c) => c.classList.remove('is-x'));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, run]);

  return (
    <Tag className={`decrypt ${className}`} onPointerEnter={hover ? () => play() : undefined}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {text.split(' ').map((w, i) => (
          <span key={i}>
            {i > 0 && ' '}
            <span className="word">{[...w].map((c, k) => <span className="ch" key={k}>{c}</span>)}</span>
          </span>
        ))}
      </span>
    </Tag>
  );
}
