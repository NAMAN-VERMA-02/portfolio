// Renders the pictures in public/film from the scenes themselves, for browsers without 3D. Run again after changing a scene:
//   npm run dev -- --port 5199      then      node tools/film.mjs press|inside path/to/playwright-core [wide|tall]
// or   node tools/film.mjs plate path/to/playwright-core folder/with/the/still/lifes
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const [what, core = 'node_modules/playwright-core', shape = 'wide'] = process.argv.slice(2);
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
  // the mended plate and the bare one on a clear background, for tools/still/finish.py: one seam per known pull request
  plate: async () => {
    const [{ plates }, { merged }] = await Promise.all([import('/src/gl/plate.js'), import('/src/data/openSource.js')]);
    return (await plates(merged.length)).map((c, i) => [i ? 'plate-bare' : 'plate-gold', c.toDataURL('image/png')]);
  },
  // the whole film inside the crack, wide and tall: 128 pictures each (FRAMES in Inside.jsx)
  inside: async (shape) => {
    const font = await new FontFace('Anek Latin', 'url(/fonts/anek-latin.woff2)', { weight: '100 800' }).load();
    document.fonts.add(font);
    const [{ CrackScene }, { LINES }, { LENGTH, direct }] = await Promise.all([import('/src/gl/CrackScene.js'), import('/src/data/run.js'), import('/src/gl/crackFilm.js')]);
    const s = new CrackScene(document.createElement('canvas'), LINES), out = [];
    await s.load();
    s.q = 1.3;
    s.resize(...(shape === 'wide' ? [1200, 500] : [560, 910]));
    for (let i = 0; i < 128; i++) {
      const X = (i / 127) * LENGTH; // with a mouse the page adds the visitor's torch itself, so the wide film has none
      s.fresh = true;
      for (let k = 0; k < 9; k++) s.render({ ...direct(X), t: 4 + X * 1.4, look: [0.45 * Math.sin(X * 1.7), -0.35 + 0.2 * Math.cos(X * 2.3)], torch: shape === 'wide' ? 0 : 1, grain: 0, still: true, dt: 0.05 });
      out.push([`${shape === 'wide' ? 'inside' : 'inside-tall'}-${String(i).padStart(2, '0')}`, s.canvas.toDataURL('image/webp', 0.6)]);
    }
    return out;
  },
};
const dir = what === 'plate' ? shape : 'public/film';
mkdirSync(dir, { recursive: true });
let total = 0;
for (const [name, data] of await page.evaluate(scenes[what], shape)) {
  const file = Buffer.from(data.split(',')[1], 'base64');
  total += file.length;
  writeFileSync(`${dir}/${name}.${what === 'plate' ? 'png' : 'webp'}`, file);
}
console.log(`${(total / 1000) | 0} kB`);
process.exit(); // the browser goes with it
