import { useEffect, useRef, useState } from 'react';
import { reduced } from '../lib/motion.js';
import { findProject } from '../data/projects.js';

// The full stop of the headline: a black square that opens into a film of the real page, and leads there.
export default function JustAPage() {
  const box = useRef(null);
  const clip = useRef(null);
  const [near, setNear] = useState(false);
  const [on, setOn] = useState(false); // enough of it on screen
  const [open, setOpen] = useState(reduced);

  useEffect(() => {
    const load = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); load.disconnect(); } }, { rootMargin: '100% 0px' });
    const play = new IntersectionObserver(([e]) => { setOn(e.intersectionRatio >= 0.4); }, { threshold: [0, 0.4] });
    load.observe(box.current);
    play.observe(box.current);
    return () => { load.disconnect(); play.disconnect(); };
  }, []);

  useEffect(() => {
    if (on) setOpen(true);
    if (on) clip.current?.play().catch(() => { /* autoplay refused: the still picture stays */ });
    else clip.current?.pause();
  }, [on, near]);

  return (
    <a ref={box} className={`jp ${open ? 'is-open' : ''}`} href={findProject('just-a-page').live} target="_blank" rel="noreferrer" data-cursor="Fall in" aria-label="Open Just a page: stairs in a deep well, with the words of the story painted across them">
      <span className="jp__hole">
        {near && (reduced
          ? <img src="/film/just-a-page.webp" alt="" />
          : <video ref={clip} src="/film/just-a-page.mp4" poster="/film/just-a-page.webp" muted loop playsInline preload="auto" disablePictureInPicture />)}
      </span>
    </a>
  );
}
