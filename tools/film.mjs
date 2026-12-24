// Renders the pictures in public/film from the scenes themselves, for browsers without 3D. Run again after changing a scene:
//   npm run dev -- --port 5199      then      node tools/film.mjs press|inside|plate path/to/playwright-core [wide|tall]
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
  // the plate coming together, on a clear background: 36 pictures (FRAMES in OpenSource.jsx), one seam per known fix
  plate: async () => {
    const [{ PlateScene }, { merged }, { clamp, ramp }] = await Promise.all([import('/src/gl/PlateScene.js'), import('/src/data/openSource.js'), import('/src/lib/motion.js')]);
    const canvas = document.createElement('canvas'), s = new PlateScene(canvas), n = merged.length, out = [];
    await s.load();
    canvas.width = canvas.height = 860;
    for (let k = 0; k < 36; k++) {
      const p = k / 35;
      s.render({ gap: 1 - ramp(p, 0.02, 0.32), fill: merged.map((_, i) => clamp((p - 0.28 - (i * 0.56) / n) / 0.1)), lamp: [-0.45 + p * 0.5, 0.55], t: p });
      out.push([`plate-${String(k).padStart(2, '0')}`, canvas.toDataURL('image/webp', 0.72)]);
    }
    return out;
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
mkdirSync('public/film', { recursive: true });
let total = 0;
for (const [name, data] of await page.evaluate(scenes[what], shape)) {
  const file = Buffer.from(data.split(',')[1], 'base64');
  total += file.length;
  writeFileSync(`public/film/${name}.webp`, file);
}
console.log(`${(total / 1000) | 0} kB`);
process.exit(); // the browser goes with it
