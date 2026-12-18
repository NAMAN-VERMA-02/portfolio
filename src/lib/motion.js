import Lenis from 'lenis';

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const ramp = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// One animation loop for the whole site. `view.y` is the scroll position for this frame: reading it once,
// before anything writes styles, saves the browser from redoing layout for every reader.
export const view = { y: window.scrollY };
let lenis = null;
const subs = new Set();
let raf = 0;
let last = 0;
function tick(t) {
  // booked first: if one scene throws, the cursor and the scrolling carry on
  raf = subs.size ? requestAnimationFrame(tick) : 0;
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  lenis?.raf(t);
  view.y = window.scrollY;
  subs.forEach((f) => f(t / 1000, dt));
}
export function onFrame(f) {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(tick);
  return () => subs.delete(f);
}

export const pointer = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
window.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.seen = e.pointerType === 'mouse';
}, { passive: true });

// Weighted wheel scrolling. Touch and reduced motion keep the native scroll.
export function startScroll() {
  if (reduced) return () => {};
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
  const off = onFrame(() => {}); // keeps the loop running
  return () => {
    off();
    lenis.destroy();
    lenis = null;
  };
}
export function scrollTo(target, immediate = false) {
  if (immediate) lenis?.resize(); // a new page can be longer than the one it measured
  if (lenis) lenis.scrollTo(target, { immediate, force: true });
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: immediate || reduced ? 'instant' : 'smooth' });
  else target?.scrollIntoView({ behavior: immediate || reduced ? 'instant' : 'smooth' });
}
export function lockScroll(on) {
  if (on) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle('is-locked', on);
}
