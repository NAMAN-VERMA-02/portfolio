// Renders the pictures in public/film from the scenes themselves, for browsers without 3D. Run again after changing a scene:
//   npm run dev -- --port 5199      then      node tools/film.mjs press|inside path/to/playwright-core
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const [what, core = 'node_modules/playwright-core'] = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)(resolve(core));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.goto('http://localhost:5199/robots.txt');

const scenes = {
  // the platen coming down, on a clear background: 24 frames (FRAMES in Press.jsx) for each theme
  press: async () => {
    const { PressScene } = await import('/src/gl/PressScene.js');
    const canvas = document.createElement('canvas'), s = new PressScene(canvas), out = [];
    await s.load();
    s.resize(900, 900);
    for (const [light, theme] of ['dark', 'light'].entries()) {
      s.shared.uLight.value = light;
      for (let i = 0; i < 24; i++) {
        for (let k = 0; k < 400; k++) s.step(0.016, 6, { sole: 3.4 - (3.3 * i) / 23, px: 0, py: 0, shake: 0 }); // long enough for the letters to stop ringing
        s.render();
        out.push([`press-${theme}-${String(i).padStart(2, '0')}`, canvas.toDataURL('image/webp', 0.6)]);
      }
    }
    return out;
  },
  // the six stops inside the crack, wide and tall
  inside: async () => {
    const font = await new FontFace('Anek Latin', 'url(/fonts/anek-latin.woff2)', { weight: '100 800' }).load();
    document.fonts.add(font);
    const [{ CrackScene }, { LINES }] = await Promise.all([import('/src/gl/CrackScene.js'), import('/src/data/run.js')]);
    const canvas = document.createElement('canvas'), s = new CrackScene(canvas, LINES), out = [];
    await s.load();
    s.q = 1.9; // nearly every pixel gets its own ray
    for (const [name, w, h] of [['inside', 1600, 860], ['inside-tall', 780, 1690]]) {
      s.resize(w, h);
      for (let i = 0; i < LINES.length; i++) {
        s.fresh = true;
        for (let k = 0; k < 20; k++) s.render({ at: i, ink: 1, t: 6 + i, grain: 0, still: true });
        out.push([`${name}-${i}`, canvas.toDataURL('image/webp', 0.72)]);
      }
    }
    return out;
  },
};
mkdirSync('public/film', { recursive: true });
let total = 0;
for (const [name, data] of await page.evaluate(scenes[what])) {
  const file = Buffer.from(data.split(',')[1], 'base64');
  total += file.length;
  writeFileSync(`public/film/${name}.webp`, file);
}
console.log(`${(total / 1000) | 0} kB`);
process.exit(); // the browser goes with it
