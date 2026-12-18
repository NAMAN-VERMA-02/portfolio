// A small PIBT planner (priority inheritance with backtracking), the same idea swarmgrid uses.
// Robots fetch a shelf, carry it to a station on the bottom row, take it back, then get a new order.
export const COLS = 30, ROWS = 15;
const N = COLS * ROWS;
const at = (x, y) => y * COLS + x;
export const isShelf = (c) => {
  const x = c % COLS, y = (c / COLS) | 0;
  return y >= 1 && y <= 11 && y % 3 !== 0 && x >= 2 && x <= COLS - 3 && (x - 2) % 6 !== 5;
};
export const stations = [3, 9, 15, 21, 27].map((x) => at(x, ROWS - 1));
const shelves = Array.from({ length: N }, (_, c) => c).filter(isShelf);
const near = Array.from({ length: N }, (_, c) => {
  const x = c % COLS, y = (c / COLS) | 0;
  return [x > 0 && c - 1, x < COLS - 1 && c + 1, y > 0 && c - COLS, y < ROWS - 1 && c + COLS].filter((v) => v !== false);
});
const maps = new Map();
// Distance to a goal. Empty robots may pass under shelves, loaded ones keep to the aisles.
function dist(goal, loaded) {
  const key = goal * 2 + (loaded ? 1 : 0);
  if (!maps.has(key)) {
    const d = new Int16Array(N).fill(9999), q = [goal];
    d[goal] = 0;
    for (let i = 0; i < q.length; i++)
      for (const n of near[q[i]]) if (d[n] === 9999 && !(loaded && isShelf(n) && !isShelf(q[i]) && n !== goal)) { d[n] = d[q[i]] + (loaded && isShelf(n) ? 3 : 1); q.push(n); }
    maps.set(key, d);
  }
  return maps.get(key);
}
export function createFleet(count, rnd = Math.random) {
  const pick = (a) => a[(rnd() * a.length) | 0];
  const cells = Array.from({ length: N }, (_, c) => c).sort(() => rnd() - 0.5).slice(0, count);
  const robots = cells.map((c, i) => { const home = pick(shelves); return { id: i, at: c, from: c, home, goal: home, job: 0, age: rnd() }; });
  let delivered = 0;
  function step() {
    for (const r of robots) {
      r.from = r.at;
      if (r.at === r.goal) {
        r.job = (r.job + 1) % 3;
        r.age = rnd();
        if (r.job === 0) r.home = r.goal = pick(shelves);
        else if (r.job === 1) r.goal = pick(stations);
        else { r.goal = r.home; delivered++; }
      } else r.age += 1;
    }
    const here = new Map(robots.map((r) => [r.from, r])), taken = new Map(), next = new Map();
    const plan = (r, parent) => {
      const d = dist(r.goal, r.job > 0);
      const opts = [...near[r.from], r.from].sort((a, b) => d[a] - d[b] || rnd() - 0.5);
      for (const c of opts) {
        if (taken.has(c) || (parent && c === parent.from)) continue;
        const other = here.get(c);
        taken.set(c, r);
        next.set(r, c);
        if (other && other !== r && !next.has(other) && !plan(other, r)) { taken.set(c, other); continue; }
        return true;
      }
      taken.set(r.from, r);
      next.set(r, r.from);
      return false;
    };
    for (const r of [...robots].sort((a, b) => b.age - a.age)) if (!next.has(r)) plan(r, null);
    for (const r of robots) r.at = next.get(r);
    return delivered;
  }
  return { robots, step };
}
