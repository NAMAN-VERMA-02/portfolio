// The intro waits for the portrait; the portrait waits for the intro to lift.
let done;
export const stageReady = new Promise((r) => { done = r; });
export const markReady = () => done();

let lifted = true;
export const introDone = () => lifted;
export const setIntro = (on) => { lifted = !on; };

// Heavy scenes further down load one after another once the portrait has settled, or at once if the visitor gets there first.
let settle;
let queue = new Promise((r) => { settle = r; });
export const markSettled = () => settle();
export function whenNeeded(el, load) {
  let begun = false;
  const go = () => {
    if (begun) return undefined;
    begun = true;
    io.disconnect();
    return load();
  };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); }, { rootMargin: '60% 0px' });
  io.observe(el);
  queue = queue.then(() => new Promise((r) => { (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }); })).then(go).catch(() => {});
  return () => {
    begun = true;
    io.disconnect();
  };
}
