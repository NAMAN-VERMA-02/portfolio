# Naman Verma · Portfolio

![The home page: Naman in a green overshirt, surrounded by bands of colour](public/images/og.jpg)

**Live:** https://naman-verma-dev.vercel.app

The design comes from photoelasticity. Clear plastic looks plain until you load it; between two polarisers, the stress shows up as bands of colour. My projects are about putting software under load, so the site works the same way: it stays neutral until you press on something.

## What to try

- **Press and hold the portrait.** It comes apart into tens of thousands of grains, then comes back as a different photo.
- **Scroll into the press.** My name stands in glass on a hydraulic press. Scrolling lowers it, and a click slams it.
- **Go inside the crack.** The press cracks the name, and the page goes in through the gap. An AI agent's four failures happen in front of you: the floor drops away, light floods past the cap, the walls close in, a step goes missing. Press and hold to hit the glass, and the tool built for that failure puts it right. The mouse is a torch, and some notes only show in its light. **Play the film** runs it by itself in under a minute; sound is off until you ask for it.
- **Mend the plate.** Every pull request merged into somebody else's project is a seam of gold in a broken plate. Scrolling puts it back together, pointing at a seam lights up its fix, and pressing breaks it again.
- **Find the five lies.** An agent says all tests pass. Move wirecheck's lens over its code.
- **Look at the walls.** Each line only reads right from the one spot where the camera stops. As in real broken glass, the surface gets smoother the closer you are to where the break began.
- **Follow the wheel.** The scrollbar is a disc with my name on it. It turns once for every screen you scroll, rests when you stop, and lands after my name in the footer as the full stop. Drag it to scrub, click it to go back up.
- **Open a project.** Its name and demo move across to the new page, and Back returns you to the same spot.
- **Type in the contact form.** Every key lands on the glass letter.
- **Lean on the footer.** The letters give, show their colours and spring back.
- **Hover a heading.** It scrambles and turns into Hindi. The translations live in `src/data/hindi.js`.
- **Turn the theme switch.** A real polariscope has a dark field and a light field, a quarter turn apart.

## Thirteen projects, thirteen materials

Every project has a page with a working demo, and the page is made of what the project is about. Figures come from each project's README or results.

| Project | The page is | The demo |
|---|---|---|
| wirecheck | a pull request | a lens that shows five lies in an agent's change |
| capproof | a bill | 30 calls against a spending cap |
| tokentax | a night that ends in sunrise | one dot per token, in 12 languages |
| mcpfuzz | a split terminal | the vulnerable build against its fixed twin |
| agentreplay | a cassette card | the recording against a changed agent |
| snapfind | search results | its own 100 test screenshots, and how each search did |
| swarmgrid | a warehouse aisle | robots that plan their routes as you watch |
| Just a page | a white page with a hole in it | the full stop opens into a film of the real page |
| slotwise | an instrument panel | the benchmark's floor, with 1 to 16 pickers |
| loadwise | four crates | the solver's own load plan and its auctions |
| TableTap | tickets on a kitchen rail | a phone and a kitchen sharing an order |
| SETU | a line between two banks | what the hub can and can't read |
| Abhed | a ledger chained with SHA-256 | an approval that one rupee voids |

## Pages

`/` · `/work` · `/work/<slug>` · `/about` · `/codex` · `/contact`

## Stack

React 18, Vite, three.js, Lenis and plain CSS. The contact form is a Vercel function that sends mail through Resend.

```
src/gl/          portrait, press, crack, plate and letter scenes, with their shaders and shared palette
src/worlds/      one demo per project (pibt.js is a small robot planner, with a test)
src/components/  hero, press, wheel, cursor, decrypting text, case study, footer, ...
src/data/        all content: projects, pull requests, photos, profile, replay data for two demos
src/lib/         one animation loop, section positions, loading order, theme, hashing
src/styles/      case.css holds the thirteen materials, worlds.css the home page sections
src/router.jsx   pages, and what travels between them
tools/           renders public/film: the press and the whole crack film as pictures, for browsers without 3D
public/3d/       meshes modelled in Blender, gzipped; each vertex stores how thin or how shaded it is
public/portraits/  cut-outs, each with a map of depth and distance from the outline
```

## Run it

```bash
npm install
npm run dev
npm test        # no two robots collide; only real fixes count as merged fixes
npm run build
```

## Change things

- **Add a project:** add an object to `src/data/projects.js`. It gets a row and its own page. Set `world: true` and add a demo in `src/worlds/` to give it a section on the home page; a project without a section lists its demo in `src/pages/ProjectPage.jsx`. Its material goes in `src/styles/case.css`.
- **Merged pull requests:** the list updates itself from GitHub's search API. If GitHub doesn't answer, the checked list in `src/data/openSource.js` stays. Pull requests to friends' repositories, or that only list one of my projects somewhere, are left out.
- **Titles and link previews:** `src/data/meta.js`. The build writes one HTML file per page, so a shared project link shows that project. The preview pictures in `public/og/` are 1200 × 630 screenshots of the pages, so retake one when its page changes.
- **Contact form:** set `RESEND_API_KEY` (and optionally `CONTACT_TO`) in Vercel. Without a key, the form tells the visitor to email me instead.

## Accessibility

With reduced motion turned on, the particles, smooth scrolling and scrambled text are off, the hero becomes a normal page and the case studies stand still. Without WebGL, the still photo stays. The demos work from the keyboard.

Type: Anek by Ek Type and Tiro Devanagari by Tiro Typeworks, both under the SIL Open Font License.
