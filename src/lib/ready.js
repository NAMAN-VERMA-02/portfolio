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
// A browser short of memory can refuse 3D for a moment, so ask a few times. `meanwhile` runs at the first refusal.
export async function patiently(make, meanwhile = () => {}) {
  for (const wait of [900, 2500, 6000]) {
    try {
      return make();
    } catch {
      meanwhile();
      await new Promise((r) => { setTimeout(r, wait); });
    }
  }
  return make();
}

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
