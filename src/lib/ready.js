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

// Heavy scenes load only once the visitor is close to them: `near` says how close.
export function whenNeeded(el, load, near = innerWidth < 800 ? '150%' : '200%') {
  let begun = false;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || begun) return;
    begun = true;
    io.disconnect();
    load();
  }, { rootMargin: `${near} 0px` });
  io.observe(el);
  return () => {
    begun = true;
    io.disconnect();
  };
}
