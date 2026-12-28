// Where every section starts, measured only when the page changes size. Reading layout on every frame is what makes scrolling stutter.
let list = [];
let max = 1;
const top = (el) => { let t = 0; for (let n = el; n; n = n.offsetParent) t += n.offsetTop; return t; };

function measure() {
  max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  list = [...document.querySelectorAll('[data-section], [data-tone]')].map((el) => {
    let y = 0;
    if (el.classList.contains('world')) {
      // these stick to the top, so their own offset moves; count up from the start of the stack
      y = top(el.parentElement);
      for (let s = el.previousElementSibling; s; s = s.previousElementSibling) y += s.offsetHeight;
    } else y = top(el);
    return { el, name: el.dataset.section, get tone() { return el.dataset.tone || ''; }, top: y, bottom: y + el.offsetHeight };
  });
}
export const scrollMax = () => max;
export const sectionAt = (y) => { let hit = null; for (const s of list) if (s.top <= y && s.bottom > y) hit = s; return hit; };
export const sectionOf = (el) => list.find((s) => s.el === el);
// On the home page the next section slides over a project, which an IntersectionObserver can't see.
export function covered(el, y) {
  const world = el.closest('.world'), s = world && sectionOf(world);
  return !!s && s.bottom - y < innerHeight * 0.25;
}

export function watchSections() {
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  addEventListener('resize', measure);
  measure();
  return () => {
    ro.disconnect();
    removeEventListener('resize', measure);
  };
}
