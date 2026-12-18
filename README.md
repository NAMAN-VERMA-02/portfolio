# Naman Verma · Portfolio

![The home page: Naman in a green overshirt, surrounded by bands of colour](public/images/og.jpg)

**Live:** https://portfolio-naman-fbbb.vercel.app

The design comes from photoelasticity. Clear plastic looks plain until you load it; between two polarisers, the stress shows up as bands of colour. My projects are about putting software under load, so the site works the same way: it stays neutral until you press on something.

## What to try

- **Press and hold the portrait.** It comes apart into tens of thousands of grains, then comes back as a different photo.
- **Scroll into the press.** My name stands in glass on a hydraulic press. Scrolling lowers it, and a click slams it.
- **Follow the wheel.** The scrollbar is a disc with my name on it that rolls down the edge. Drag it to scrub, click it to go back up.
- **Hover a heading.** It scrambles and turns into Hindi. The translations live in `src/data/hindi.js`.
- **Turn the theme switch.** A real polariscope has a dark field and a light field, a quarter turn apart.
- **Use the demos.** Seven projects have their own section, in their own repository's style, with figures from a real run.

## Pages

`/` · `/work` · `/work/<slug>` · `/about` · `/codex` · `/contact`

## Stack

React 18, Vite, three.js, Lenis and plain CSS. The contact form is a Vercel function that sends mail through Resend.

```
src/gl/          portrait, press and letter scenes, with their shaders and shared palette
src/worlds/      one demo per project (pibt.js is a small robot planner, with a test)
src/components/  hero, press, wheel, cursor, decrypting text, photo strip, ...
src/data/        all content: projects, pull requests, photos, profile
src/lib/         one animation loop, section positions, loading order, theme
public/3d/       meshes modelled in Blender, gzipped; each vertex stores how thin or how shaded it is
public/portraits/  cut-outs, each with a map of depth and distance from the outline
```

## Run it

```bash
npm install
npm run dev
npm test        # the robot planner never lets two robots collide
npm run build
```

## Change things

- **Add a project:** add an object to `src/data/projects.js`. It gets a row and its own page. Set `world: true` and add a demo in `src/worlds/` to give it a section on the home page.
- **Merged pull requests:** the list updates itself from GitHub's search API. If GitHub doesn't answer, the checked list in `src/data/openSource.js` stays.
- **Contact form:** set `RESEND_API_KEY` (and optionally `CONTACT_TO`) in Vercel. Without a key, the form tells the visitor to email me instead.

## Accessibility

With reduced motion turned on, the particles, smooth scrolling and scrambled text are off and the hero becomes a normal page. Without WebGL, the still photo stays. The demos work from the keyboard.

Type: Anek by Ek Type and Tiro Devanagari by Tiro Typeworks, both under the SIL Open Font License.
