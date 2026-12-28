// The hall in metres, and the way through it. The page needs it for the captions, the scene (GalleryScene.js) for the picture.
export const WINDOWS = 6, PICTURES = 9; // four tools, the mended plate, my portrait
export const HALF = [2.75, 1.72], W = 3.6, H = 5.2, MID = 2.12, GAP = 8.6, NEAR = 0.45, DEEP = 1.5;
export const zOf = (i) => -(6 + GAP * i);
// the nine pictures hang on the left wall in two rows, the lower one shifted by half a step
export const FIRST = zOf(4) - HALF[0] - 2.2, STEP = 1.45, HALFPIC = [1.2, 0.75], ROWS = [1.66, 3.58];
export const hung = (k) => [FIRST - k * STEP, ROWS[k % 2 ? 0 : 1]]; // where the middle of picture k is, along the wall and up
export const END = hung(8)[0] - 6;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

// The walk. One unit is one window: stand for the first 0.42 of it, then walk on. Everything after the four tools has its own times.
export const LENGTH = 9.5, UNIT = 0.578; // the walk in units, and one unit in screens of scrolling
const PLATE = 4, LEAVE = 4.75, WALL = 5.25, GLIDE = 2.6, LAST = WALL + GLIDE, DRAIN = [8.45, 9.2];
const EYE = 1.78, BACK = 1.75; // eye height, and how far ahead of the middle of the wall the look lands
// where the visitor stands, and which way they look: [x, z, yaw, pitch, height]
const stand = (i) => { const side = i % 2 ? 1 : -1, x = -side * 1.75; return [x, zOf(i) + 3.85, -Math.atan2(side * W - x, 3.5) * 0.94, 0, EYE]; };
const along = (k, near) => [near ? -0.35 : 1.95, hung(0)[0] - k * 8 * STEP + (near ? 1 : BACK), near ? 1.29 : 1.26, near ? 0.12 : 0.045, EYE];
// which caption belongs to a moment: 0 to 3 the tools, 4 the plate, 5 to 13 the pictures, 14 the words on the last walk, 15 in front of
// the portrait once its colour is gone, -1 none
export const AFTER = 14, THERE = 15;
const unitOf = (item) => (item < 5 ? item + 0.2 : item < AFTER ? WALL + ((item - 4.5) / PICTURES) * GLIDE : LAST + 0.7);
export const screensTo = (item) => unitOf(item) * UNIT;

// s: how far along, in units. `end` is where the last step leads, see `facing`. Narrow screens stand closer to the pictures.
export function walk(s, end, narrow) {
  const wall = (k) => along(k, narrow), rest = (f, long) => clamp(f / long) * 0.7; // a slow step forward while you stand
  let at, k, item, drift = 0, sway = 0, on = 0;
  const go = (from, to, t) => { k = ease(clamp(t)); at = from.map((v, n) => mix(v, to[n], k)); sway = Math.sin(k * Math.PI * 4) * 0.028 * Math.sin(k * Math.PI); };
  if (s < PLATE) {
    const i = Math.min(3, Math.floor(s)), f = s - i;
    go(stand(i), stand(i + 1), (f - 0.42) / 0.58);
    drift = rest(f, 0.42) * (1 - k);
    item = k < 0.06 ? i : k > 0.94 ? i + 1 : -1;
  } else if (s < WALL) {
    go(stand(4), wall(0), (s - LEAVE) / (WALL - LEAVE));
    drift = rest(s - PLATE, LEAVE - PLATE) * (1 - k);
    item = k < 0.06 ? 4 : k > 0.9 ? 5 : -1;
    on = k;
  } else if (s < LAST) {
    k = (s - WALL) / GLIDE;
    at = wall(k);
    item = 5 + Math.min(PICTURES - 1, Math.floor(k * PICTURES));
    on = 1;
  } else {
    go(wall(1), end, (s - LAST) / (LENGTH - LAST - 0.1));
    item = s < LAST + 0.3 ? -1 : s < LENGTH - 0.55 ? AFTER : THERE;
    on = 1 - k;
  }
  at[1] -= drift;
  // the colour goes out of the last window as you come close: one more claim to check
  return { at, item, sway, still: s < LAST ? 0 : k, lamp: on, end: 1 - ease(clamp((s - DRAIN[0]) / (DRAIN[1] - DRAIN[0]))) };
}

export const PIC = [1024, 640], CUT = [229, 20, 567, 620]; // the size of a window's picture, and where my portrait sits in it
export const lensFor = (a) => (a > 1 ? 0.56 : Math.min(1.15, 0.74 / a)); // half the height of the view at distance one

// Where to stand so that the portrait in the last window covers exactly this box on the screen: the page's own first photo takes over there.
export function facing({ x, y, h }, w, hh) {
  const m = (2 * HALF[0]) / 0.94 / PIC[0], tall = CUT[3] * m, f = hh / 2 / lensFor(w / hh), far = (tall * f) / h;
  const cx = (CUT[0] + CUT[2] / 2 - PIC[0] / 2) * m, cy = MID + (PIC[1] / 2 - CUT[1] - CUT[3] / 2) * m;
  return [cx - ((x - w / 2) * far) / f, END + far - NEAR, 0, -0.02, cy + ((y - hh / 2) * far) / f];
}

// for the page: the corner of picture k and its size, in hundredths of a metre from the corner `onWall` uses
export const spot = (k) => ({ left: (hung(0)[0] - hung(k)[0]) * 100, top: (H - hung(k)[1] - HALFPIC[1]) * 100, width: HALFPIC[0] * 200, height: HALFPIC[1] * 200 });
