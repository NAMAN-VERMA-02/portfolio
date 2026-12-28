import { useEffect, useRef } from 'react';
import { finePointer, pointer, reduced } from '../lib/motion.js';
import { hindi } from '../data/hindi.js';

const POOL = 'कखगघचछजझटडतथदधनपफबभमयरलवशषसह';
const pick = () => POOL[(Math.random() * POOL.length) | 0];

// Text that decrypts out of Devanagari into English, and into Hindi while the cursor is on it.
// The English keeps its place the whole time, so nothing on the page moves. In `text`, \n starts a new line and | is where a
// line breaks on a phone. hi={null} is for places where the cursor already does something else.
export default function Decrypt({ text, hi = hindi[text], as: Tag = 'span', className = '', delay = 0, run, ...rest }) {
  const box = useRef(null);
  const en = useRef(null);
  const other = useRef(null);
  const job = useRef(0);
  const still = useRef(false); // it appeared under a cursor that was already there: English first, until the cursor has left once

  // out: scramble and stay scrambled until `then`; otherwise settle on the English, left to right
  const play = ({ wait = 0, then } = {}) => {
    if (reduced || !en.current) return;
    cancelAnimationFrame(job.current);
    const chars = [...en.current.querySelectorAll('.ch')];
    const em = parseFloat(getComputedStyle(en.current).fontSize);
    const wide = chars.map((c) => c.offsetWidth);
    chars.forEach((c, i) => c.style.setProperty('--k', Math.min(1, wide[i] / (em * 0.62)).toFixed(2)));
    const step = Math.min(34, 900 / chars.length);
    const start = performance.now() + wait;
    const times = chars.map((_, i) => (then ? Math.random() * 140 : 160 + i * step + Math.random() * 220));
    let drawn = 0;
    const frame = (t) => {
      const e = t - start, swap = t - drawn > 55;
      if (swap) drawn = t;
      let open = false;
      chars.forEach((c, i) => {
        const on = then ? e > times[i] : e < times[i];
        if (then ? e < 300 : on) open = true;
        if (on && (swap || !c.dataset.g)) c.dataset.g = pick();
        c.classList.toggle('is-x', on);
      });
      if (open) job.current = requestAnimationFrame(frame);
      else then?.();
    };
    frame(performance.now());
  };

  useEffect(() => {
    if (run === false) return undefined;
    const stop = () => {
      cancelAnimationFrame(job.current);
      en.current?.querySelectorAll('.is-x').forEach((c) => c.classList.remove('is-x'));
    };
    if (run === true) {
      const r = box.current.getBoundingClientRect();
      still.current = pointer.seen && pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom;
      play({ wait: delay });
      return stop;
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      play({ wait: delay });
      io.disconnect();
    }, { threshold: 0.2 });
    io.observe(en.current);
    return () => {
      io.disconnect();
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, run]);

  const enter = (e) => {
    if (e.clientX === pointer.x && e.clientY === pointer.y) still.current = true; // the page moved, not the cursor
    if (still.current) return;
    const el = other.current, frame = en.current.getBoundingClientRect(), wide = Math.max(frame.width, box.current.clientWidth); // clientWidth is 0 unless it is a block
    // shrink the Hindi only if it needs more room than the English has
    let size = 1;
    el.style.maxWidth = `${wide}px`; // 100% would be the width of the last line only
    el.style.fontSize = '1em';
    while (size > 0.5 && (el.scrollWidth > wide + 2 || el.offsetHeight > frame.height * 1.16)) el.style.fontSize = `${(size -= 0.05)}em`;
    const show = () => box.current?.classList.add('is-hi');
    if (reduced) show();
    else play({ then: show });
  };
  const leave = () => {
    if (still.current) { still.current = false; return; }
    box.current.classList.remove('is-hi');
    play();
  };
  const swaps = hi && finePointer;
  const words = (line) => line.split(' ').map((w, i) => (
    <span key={i}>
      {i > 0 && ' '}
      {w[0] === '|' && <br className="lie__break" />}
      <span className="word">{[...w.replace('|', '')].map((c, k) => <span className="ch" key={k}>{c}</span>)}</span>
    </span>
  ));

  return (
    <Tag ref={box} className={`decrypt ${className}`} {...rest} onPointerEnter={swaps ? enter : undefined} onPointerLeave={swaps ? leave : undefined}>
      <span className="sr-only">{text.replace(/\n/g, ' ').replace(/\|/g, '')}</span>
      <span ref={en} className="decrypt__en" aria-hidden="true">
        {text.includes('\n') ? text.split('\n').map((line) => <span key={line} className="line">{words(line)}</span>) : words(text)}
      </span>
      {swaps && <span ref={other} className="decrypt__hi" lang="hi" aria-hidden="true">{hi}</span>}
    </Tag>
  );
}
