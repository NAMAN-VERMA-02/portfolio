import { clamp, ramp } from '../lib/motion.js';

// The film inside the crack as one line of time. X is the playhead, counted in screens of scrolling. The live scene, the
// pictures for browsers without 3D and the subtitles all follow from it, so they can never disagree.
export const IN = 0.9, HOLD = 0.7, GO = 0.66, OUT = 1, N = 6;
export const LENGTH = IN + N * HOLD + (N - 1) * GO + OUT;
export const from = (i) => IN + i * (HOLD + GO);
export const stepAt = (x) => clamp(Math.floor((x - IN + GO / 2) / (HOLD + GO)), 0, N - 1);
// at every stop: by SHOWN the failure has happened and the film waits; past CAUGHT the tool is putting it right
export const SHOWN = HOLD * 0.5, CAUGHT = HOLD * 0.62;

const placeAt = (x) => {
  if (x < IN) return -1 + clamp(x / IN);
  const i = Math.min(N - 1, Math.floor((x - IN) / (HOLD + GO)));
  return i + clamp((x - from(i) - HOLD) / (i < N - 1 ? GO : OUT));
};
const JUMPS = [0.3, 0.55, 0.8];

export function direct(x) {
  const i = stepAt(x), y = (x - from(i)) / HOLD, act = ramp(y, 0.04, 0.5), fix = ramp(y, 0.6, 0.97), on = act * (1 - fix);
  const now = {
    i, at: placeAt(x), ink: ramp(x, from(i) - 0.28, from(i) - 0.12) * (1 - ramp(x, from(i) + HOLD + 0.12, from(i) + HOLD + 0.28)),
    white: ramp(x, LENGTH - OUT * 0.5, LENGTH - OUT * 0.1), heal: ramp(x, from(N - 1) + CAUGHT, LENGTH - OUT * 0.55),
    gap: 0, flood: 0, spike: 0, leap: 0, slip: 0,
  };
  if (i === 1) now.gap = on;
  if (i === 2) now.flood = on * 1.06;
  if (i === 3) now.spike = on;
  // the skipped step: the walker is suddenly further on. Then the film winds back, and he walks it properly.
  const z = (x - from(4)) / HOLD;
  if (z > 0 && z < 1 + GO / HOLD) {
    const a = ramp(z, 0.04, 0.5), back = z > 0.62;
    now.leap = back ? 3.6 * ramp(z, 0.66, 1) * (1 - clamp((x - from(4) - HOLD) / GO)) : 1.2 * JUMPS.filter((j) => a > j).length;
    now.slip = Math.max(back ? 1 - Math.abs(z - 0.64) / 0.03 : 0, ...JUMPS.map((j) => 1 - Math.abs(a - j) / 0.05), 0) * 0.16;
  }
  return now;
}
