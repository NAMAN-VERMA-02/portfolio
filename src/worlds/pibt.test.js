// Run with: node src/worlds/pibt.test.js
import assert from 'node:assert';
import { createFleet } from './pibt.js';

let s = 7;
const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
for (const n of [10, 60, 110]) {
  const { robots, step } = createFleet(n, rnd);
  let done = 0;
  for (let t = 0; t < 600; t++) {
    done = step();
    assert.equal(new Set(robots.map((r) => r.at)).size, n, 'two robots on one cell');
    const by = new Map(robots.map((r) => [r.from, r]));
    for (const r of robots) {
      const o = by.get(r.at);
      assert(!(o && o !== r && o.at === r.from), 'two robots swapped through each other');
    }
  }
  assert(done > n, `fleet of ${n} stalled at ${done} deliveries`);
  console.log(n, 'robots,', done, 'deliveries, no collisions');
}
