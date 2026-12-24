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

// For scenes that can draw fewer pixels: steps down only after a sustained slow spell, never because of one hiccup, and
// tries the next step up again after ten good seconds, less and less often.
export function easeOff(set, least = 0.49) {
  let slow = 0, good = 0, wait = 10, q = 1;
  return (dt) => {
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 0.5);
    good = slow ? 0 : good + dt;
    if (slow > 24 && q - 0.17 >= least) set((q -= 0.17));
    else if (good > wait && q < 1) { set((q += 0.17)); wait *= 2; } else if (slow <= 24) return;
    slow = good = 0;
  };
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
  lenis?.resize(); // the page can be longer than when it last measured
  if (lenis) lenis.scrollTo(target, { immediate, force: true });
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: immediate || reduced ? 'instant' : 'smooth' });
  else target?.scrollIntoView({ behavior: immediate || reduced ? 'instant' : 'smooth' });
}
export function lockScroll(on) {
  if (on) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle('is-locked', on);
}
