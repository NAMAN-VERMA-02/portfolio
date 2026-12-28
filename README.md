# Naman Verma · Portfolio

![The home page: Naman in a green overshirt on red, with the line "Naman Verma works with 48 others"](public/images/og.jpg)

**Live:** https://naman-verma-dev.vercel.app

An AI agent "wrote" the home page, and five things on it are false. Everything the agent says is black and white. Everything true has colour. The visitor gets a lens, looks through the page, and catches it lying, which is what my main project does to code.

## What to try

- **Look through the page.** The lens shows the true page under the false one. Click, or just keep scrolling, and the truth takes over the screen. On a phone the lens moves by itself, and a tap does the rest.
- **Look at the still lifes.** A cut cable, a stack of coins past its limit, a key behind a note and a stair with a step missing. No photos and no 3D package: one shader follows the light, sample by sample, and `tools/still` turns the result into pictures and loops.
- **Catch the fifth one.** There the lens finds nothing, because the run looks fine on its own. Put yesterday's recording next to it and watch which step comes and goes. That is what agentreplay does.
- **Walk through the hall.** Four windows for the four tools, then a plate mended with gold, with one seam for every pull request merged into somebody else's project. The plate stays cracked until GitHub has answered with the count. After it, nine more projects hang under one lamp that follows your scroll or your pointer.
- **Check the last claim.** The hall ends at my portrait, the colour goes out of the room, and the page makes one more claim. That one is true.
- **Watch the film.** `/film` has the glass press and the walk through the crack, where an agent's four failures happen in front of you.
- **Open a project.** Its name and demo move across to the new page, and Back returns you to the same spot.
- **Type in the contact form.** Every key lands on the glass letter.
- **Lean on the footer** of any page but the first. The letters give, show their colours and spring back.
- **Point at a heading.** Headings settle out of Devanagari letters when they arrive, and turn into Hindi under the cursor. The claims do so once they are caught: before that the cursor is the lens. The lines are in `src/data/hindi.js` and `lies.js`.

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

`/` · `/work` · `/work/<slug>` · `/about` · `/codex` · `/contact` · `/film`

## Stack

React 18, Vite, three.js, Lenis and plain CSS. The contact form is a Vercel function that sends mail through Resend.

```
src/gl/          the hall (walk.js is the way through it), press, crack and letter scenes, with their shaders and shared palette
src/worlds/      one demo per project (pibt.js is a small robot planner, with a test)
src/components/  the claims and their lens, the hall, press, cursor, case study, footer, ...
src/data/        all content: projects, pull requests, photos, profile, replay data for two demos
src/lib/         one animation loop, section positions, loading order, theme, hashing
src/styles/      case.css holds the thirteen materials, worlds.css the demos
src/router.jsx   pages, and what travels between them
tools/           film.mjs renders public/film, for browsers without 3D; still/ is the path tracer behind public/still
public/3d/       meshes modelled in Blender, gzipped; each vertex stores how thin or how shaded it is
public/portraits/  cut-outs for the About page
```

## Run it

```bash
npm install
npm run dev
npm test        # no two robots collide; only real fixes count as merged fixes; the Hindi font has every letter used
npm run build
```

## Change things

- **Add a project:** add an object to `src/data/projects.js`. It gets a row on `/work` and its own page. The hall has nine frames: their pictures are in `public/still/frames.webp`, one under the other, in the order of `rest` in `HomePage.jsx`. Its demo goes in `src/worlds/`. Its material goes in `src/styles/case.css`.
- **The five claims:** `src/data/lies.js`. Keep the false ones harmless: none may claim a job, a grade or a result.
- **The still lifes:** `node tools/still/serve.mjs <folder>`, open `http://localhost:5199/?scene=0&true=1&w=1920&h=1200&n=200&name=wire-true`, then `python tools/still/finish.py <folder>`. For the gallery, also render each scene with `&mask=1&w=1024&h=640&n=8&name=m-wire-true`. The scenes are in `tools/still/scene.glsl`. The plate in the gallery comes from `tools/film.mjs plate`.
- **Merged pull requests:** the list updates itself from GitHub's search API. If GitHub doesn't answer, the checked list in `src/data/openSource.js` stays. When the count changes, the page paints a new plate with that many seams. Pull requests to friends' repositories, or that only list one of my projects somewhere, are left out.
- **Titles and link previews:** `src/data/meta.js`. The build writes one HTML file per page, so a shared project link shows that project. The preview pictures in `public/og/` are 1200 × 630 screenshots of the pages, so retake one when its page changes.
- **Contact form:** set `RESEND_API_KEY` (and optionally `CONTACT_TO`) in Vercel. Without a key, the form tells the visitor to email me instead.

## Accessibility

The home page needs no 3D: without it, the hall shows one large picture for each caption. Every claim has a button, so the lens is never the only way to the truth, and a screen reader hears one page at a time, never both. With reduced motion turned on, nothing moves by itself and the button swaps the two pages at once. The demos work from the keyboard.

Type: Anek by Ek Type and Tiro Devanagari by Tiro Typeworks, both under the SIL Open Font License.
