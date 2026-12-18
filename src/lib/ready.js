// The intro waits for the portrait; the portrait waits for the intro to lift.
let done;
export const stageReady = new Promise((r) => { done = r; });
export const markReady = () => done();

let lifted = true;
export const introDone = () => lifted;
export const setIntro = (on) => { lifted = !on; };

// Heavy scenes further down load one after another once the portrait has settled, or at once if the visitor gets there first.
// A phone has less to spare, so there they load only when the visitor is about a screen and a half away.
let settle;
let queue = new Promise((r) => { settle = r; });
export const markSettled = () => settle();
export function whenNeeded(el, load) {
  const small = innerWidth < 800;
  let begun = false;
  const go = () => {
    if (begun) return undefined;
    begun = true;
    io.disconnect();
    return load();
  };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); }, { rootMargin: small ? '150% 0px' : '60% 0px' });
  io.observe(el);
  if (!small) queue = queue.then(() => new Promise((r) => { (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }); })).then(go).catch(() => {});
  return () => {
    begun = true;
    io.disconnect();
  };
}
