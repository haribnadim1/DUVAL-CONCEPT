# Project map: Duval Clinic 3D site

Read this first in a new session. It says what the site is, where everything lives, how pages are built, and the rules.

## 1. What it is

Website concept for **Duval Digital Smile Design Polyclinic**, 252 Jumeira Street, Dubai (a dental clinic: veneers, smile design).

- **Home** is a 3D experience: a loading screen (blue, nav on top, the clinic's "duvʌl" sign letters drawn as a lit SVG with the 3D molar standing between the tall d and l stems, Enter bottom right), then a silk curtain you scroll open, then a small 3D island. Each building on the island is one place (About, Smile design, Treatments, Contact, Reviews...). After the curtain the camera stays on the whole island (labels in view, `homeDist()` in `src/world/main.js`); there is no visible headline (only a hidden h1). On phones `measurePhone()` sizes the island to the space below the top bar and shifts it there with a camera view offset; labels are kept inside the screen. Opening any address starts on the island; only "Back to the island" from a View-more page returns to its place. The address bar stays on `/` while exploring (history entries still work for Back). Clicking a building flies the camera there and opens a side panel.
- Each panel has a bronze-gold **"View more"** (`.panel__more`), the panel's one main action, which goes to a normal full page at `/info/<slug>/` **in the same tab**. Booking is one quiet line under it. Browser Back and "Back to the island" return to the place the visitor left (bfcache, or `history.state` after a reload).
- Labels say what each place is ("Contact"); the building's island name ("The lighthouse") follows small, only above 1280 px wide. Hovering a building or its label grows the building a little (overview only). First visit only: the six labels glow one after another (`hintOnce()`, `localStorage` `duval-hinted`).
- **WhatsApp moon** (`src/moon/`): a realistic moon pinned top right of the island view (brown-grey shader stone, craters, the chat bubble dug in as a trench). Tap opens a small card with the WhatsApp link. Hidden while a panel is open. It is an add-on: loaded by one `<script>` line in `index.html`, it only reads `window.duvalWorld`. To remove it, delete that line (and the folder).
- Phones: the desktop place row `#placeNav` becomes a swipeable bar along the bottom on the overview (hidden while a panel is open); `measurePhone()` fits the island above it and labels stay above it.

**Stack**
- Vite 8, three.js r187, plain JS modules. No framework, no TypeScript.
- Fonts come from Fontsource.
- MapLibre 6.21 is vendored under `public/vendor/` for the Contact map.

**Hosting**
- Static site on Cloudflare Workers (static assets), configured in `wrangler.jsonc`.
- Live at https://duval-concept.haribnadim1.workers.dev.
- The whole site is **noindex** (`public/_headers` plus a meta tag). Keep it that way until launch.

## 2. Commands

```bash
npm run dev          # dev server, port 4500
npm run build        # builds to dist/ and writes one HTML file per address
npx vite preview --port 4600   # serve dist/ (rebuild first)
npx wrangler deploy  # publish dist/ to Cloudflare
```

## 3. Addresses (built by `vite/pages.js`)

| Address | What | Source |
|---|---|---|
| `/` | Island home with loader and curtain | `index.html` -> `src/main.js` |
| `/<slug>/` (e.g. `/ceramic-veneers/`) | Same island; flies to that place only when arriving from its `/info/` page ("Back to the island"), otherwise opens on the island | Copy of `index.html` with its own title |
| `/info/<slug>/` | Full page for that place, pre-rendered HTML | `page.html` -> `src/page/main.js`, markup from `src/page/render.js` |
| `/world.html` | The island alone, without loader or curtain (for testing) | `world.html` -> `src/world/main.js` |
| `/404.html` | Unknown address: island home | |

In dev, `/info/*` is served from `page.html` and rendered in the browser. In the build it is pre-rendered.

Slugs and titles live in **`src/routes.js`** (`ROUTES`). Place ids: `clinic, smile, treatments, abroad, contact, reviews` plus 9 services `consultation, xray, veneers, rootcanal, fillings, cleaning, whitening, implants, crowns`.

## 4. File map

### Data (no DOM, no three.js; the build reads these)
| File | Holds |
|---|---|
| `src/config.js` | **Every clinic fact**: name, address, phone, WhatsApp, hours, DHA licence, Google rating, map pin. Exports `CLINIC`, `VISIT`, `waLink()`, `telLink()`. |
| `src/routes.js` | id -> path, title, description. `pathFor`, `pagePathFor`, `idFromPath`. |
| `src/content.js` | Words for every place: island name, short label, panel title and body, kind (`place`, `hub`, `contact`, `reviews`, `service`). |
| `src/reviews/videos.js` | The real patient review videos (files in `public/reviews/v/NN.mp4` and `.jpg`). |
| `src/treatment/data/*.js` | Full content for each designed treatment page (all 9 services). `shared.js` holds the review themes used on most pages. |

### Home: loader, curtain, island
| File | Does |
|---|---|
| `index.html` | Loader markup, intro text, island UI. An inline script adds `html.is-return` when you come back from an `/info/` page or have seen the intro before (`localStorage` `duval-seen`, set when the curtain opens), so you skip the loader and curtain. Add `?intro` to the address to see them again. |
| `src/main.js` | Home flow: loader -> Enter -> curtain -> scroll opens it -> island. Wheel, touch and key input. `?p=0..1` freezes the curtain for screenshots. |
| `src/loader.js` + `src/loading.js` | Loading count. The count runs on a calm, time-based curve (about 5 s) but never reaches 100 until real loading is done (`loading.js` steps). |
| `src/glass-tooth.js` | 3D molar on the loading screen (marching cubes SDF): a molar after the owner's reference sheet: about as wide as tall, plump crown with four big cusps and a soft dip, one continuous taper into four roots under a tall arch (the body is a loft of the sheet's front outline with the arches carved out). Frosted blue: deeper core, white-lilac glowing edges, milky towards the root tips (shader tweak in `onBeforeCompile`). Hovers; the pointer steers a slow turn (right of centre turns right, left turns left). Transparent canvas; the background and wordmark are HTML in `index.html`. |
| `src/cloth-curtain.js` | Curtain as simulated silk cloth (Verlet), in the loading screen's blue. Main version. |
| `src/curtain.js` | Shader curtain, the fallback if the cloth cannot start. |
| `src/intro.css` | Loader, curtain and intro styles. |
| `src/world/main.js` | The island: renderer, lights, camera controls, labels, fly-to, side panel, prev/next stepper, history and addresses. `warmUp()` draws every view once before Enter. Answers the BroadcastChannel `'duval'` ping. Exposes `window.duvalWorld` (`ready`, `setIntro`, `open`). |
| `src/world/planet.js` | Island terrain, paths and water on a small sphere. |
| `src/world/buildings.js` | The 6 main buildings (clinic, studio, pavilion, pier, lighthouse, cinema), built from boxes and cylinders. `BUILDERS.clinic` is also used on the Contact map. |
| `src/world/houses.js` | The 9 small treatment houses. |
| `src/world/props.js` | Kenney and Quaternius nature models scattered around, plus boats. |
| `src/world/places.js` | Where each place sits (lat/lon on the sphere). |
| `src/world/bake.js`, `noise.js` | Geometry merging, seeded noise. |
| `src/world/world.css` | Island UI: chips, panel, stepper, menu. |

### Full pages (`/info/...`)
| File | Does |
|---|---|
| `src/page/render.js` | All page HTML as strings. `renderShell(id)` picks the layout: **reviews** -> `roomShell`, **contact** -> `mapShell`, has a `TREATMENTS` entry -> treatment page, otherwise the generic page (hero, body, blocks, coming soon, prev/next). Header, footer and logo live here. |
| `src/page/main.js` | Page script: renders in dev, reveal on scroll, "Back to the island" (`history.back()` when the previous entry in this tab is the island, else follows the link). Loads modules **only if** their section exists: `[data-visit-map]`, `[data-layers]`, `[data-story]`, `[data-room]`. |
| `src/page/page.css` | Base tokens (colours, fonts) and the generic page. |
| `src/about/*` | About page (`/info/about/`, id `clinic`): `markup.js` (all words, facts from `config.js`), `about.css` (ivory, navy, bronze; heavy grotesk), `about.js` (facade settles on scroll, manifesto lights word by word, rooms slide sideways while pinned; phones swipe). Photos in `public/about/` (from `dslr/`, made with sharp). |
| `src/reviews/*` | Reviews page: a full-screen "lounge" with a looping row of videos (CSS 3D, no library). |
| `src/visit/*` | Contact page: full-screen map scroll story. An illustrated Dubai map (`public/visit/dubai-map*.webp`) hands over to a real recoloured MapLibre map, which tilts into 3D on the clinic with the clinic model, route and facade photo. |
| `src/treatment/*` | Designed treatment pages (see section 5). |

### Treatment page system (`src/treatment/`)
| File | Does |
|---|---|
| `index.js` | `TREATMENTS = { consultation, xray, veneers, ... }`. Register new data files here. |
| `data/<id>.js` | Every word on one page plus its setup: `accent` (page colour), `layers.layout` (`side` or `up`), `layers.parts` (3D part names), `steps.story` (story file name). |
| `markup.js` | Pure HTML from a data file: pinned layers section, steps with 3D story, fit lists, patient videos (if `voices`), care, FAQ, CTA. Wraps it all in `.tp-page` with `--glow` set to the accent. |
| `layers.js` | Scroll controllers. `initLayers` picks the active part from scroll; `initStory` turns which step is in view into the story's progress. |
| `layers-scene.js` | Exploded parts for the top section. `side` lays parts left to right (labels above), `up` stacks them (labels on the left). The active part glows in the accent colour. With `layers.merge` in the data file, one more scroll stage joins the parts into one tooth (`{ slim, hide }` options; on root canal, veneers, cleaning, whitening). |
| `parts.js` | `PARTS` registry: every part name a data file can use (tooth, bond, veneer, plaque, tartar, stain, enamelShell, dentinFront, molarCrown, molar, roots, dentin, pulp, molarCavity, filling, fillingBond, crownCap, cement, stump, abutment, implant, gum, bone). |
| `anatomy.js` | Back-tooth (molar) shapes, roots, pulp, implant, abutment, bone, gum collar and socket, deposits, shade guide, and materials (incl. an X-ray look). |
| `tooth-parts.js` | Front-tooth shapes (crown, root, shells), base materials, glow sprite, `studio()` (renderer + environment + lights). |
| `story-scene.js` | Runs a step story: loads `stories/<name>.js`, fits the camera, eases progress. |
| `stories/*.js` | One 3D story per treatment (consultation, xray, veneers, rootcanal, fillings, cleaning, whitening, implants, crowns). `kit.js` has shared pieces: front-tooth row, gum, molar, scan ring, light cone, sparkles, `ramp`/`bump` timing. Stage n should finish by step n. |
| `treatment.css` | Treatment page styles. Font is **Schibsted Grotesk** (one family, no uppercase labels). |

### Other
- `public/models/`: CC0 models (credits in `CREDITS.md`).
- `public/visit/`: facade photo and the two illustrated maps.
- `public/vendor/maplibre-6.21.0/`: vendored ESM build. It is loaded with `import('/vendor/...')` and Vite ignores it on purpose.
- `scripts/prep-review-videos.sh`: turns raw videos into `public/reviews/v/NN.mp4` and `.jpg`.

## 5. How to add or change a designed treatment page

1. Write `src/treatment/data/<id>.js` (copy a similar one). Set `accent`, `layers.layout`, `layers.parts` and `steps.story`.
2. Part names must exist in `parts.js` `PARTS`. New parts go there, built from `anatomy.js` or `tooth-parts.js`.
3. The steps story is `stories/<steps.story>.js`: export `default async function build({ scene, renderer, accent, reduced })` returning `{ view: { w, h, target, lift }, update(s, time) }`. `s` is the step as a number (0 = first step). Finish each stage by its step number so it is complete when that step is read.
4. Register it in `src/treatment/index.js`.
5. `npm run build`. The page at `/info/<slug>/` uses the treatment layout automatically.

## 6. Page status (December 2026)

**Done:** About (clinic and team), Contact (map), Reviews (lounge), all 9 treatment pages (consultation, X-ray, veneers, root canal, fillings, cleaning, whitening, implants, crowns).

**Basic only:**
- Smile design
- Visiting from abroad
- Treatments hub (a list)

**Needs the clinic to confirm:**
- Area name: "Jumeira First" or "Jumeira 2" (see `config.js`)
- Opening hours
- Instagram handle
- Team names, titles and portraits (About page shows the team counts only)
- Microscope claim
- Typical veneer visits and days
- Treatment pages: whitening method, filling and crown materials, X-ray types, whether the plan and cost are given in writing (search `TODO(clinic)` in `src/treatment/data/`)
- Review video details
- The Contact page has no footer, so the DHA licence line is missing there

## 7. Rules (from the client and owner)

- **Honest content only.** No invented reviews, quotes, prices, names or claims. Write general dental facts as general ("usually", "often"). Use team titles exactly as on the Dubai health register (Dr. Duval Aloush is a **General Dentist**). Mark unknowns `TODO(clinic)`.
- **No AI-looking design:**
  - No small uppercase labels above headings.
  - No slogan headings ending in a full stop.
  - No grids of same-size cards.
  - No thin serif paired with a small sans on new pages.
  - Real 3D and real craft over flat templates.
- **Writing style:** no em dashes, no emojis, plain words.
- **Home intro:** never change the curtain opening driver or the `setIntro` mapping in `src/main.js`, and never zoom the camera in during the intro. The owner rejected both.
- Keep the site **noindex**.
- Keep it fast: three.js and the 3D modules load only on pages that use them. Every scene renders only while it is on screen.

## 8. Gotchas

- **CSS minifier (lightningcss):** it drops a standalone `translate:` property when the same rule also has `transform`. Put the offsets inside `transform`.
- **MapLibre:**
  - `maplibre-gl.css` sets `.maplibregl-map{position:relative}`, so override it for absolutely positioned maps.
  - Markers get their own `transform`, so animate a wrapper element inside the marker instead.
- **Glass in three.js:** `transmission` on a transparent canvas samples the empty background and turns grey. Use opacity instead.
- **Flat shading on bent shapes:** an extruded shape bent afterwards shades flat (big triangles). Build ring meshes instead (see `pillow()` in `tooth-parts.js`).
- **Headless screenshots:** use a tool outside the repo, `../_tools/shot.mjs`. Use `NOWAIT=1` on pages without the island. Headless Chrome is capped at 30 fps and may show WebGL a moment late.
- **Contact map:** `scrollRestoration` is set to manual so the scroll story always starts at the top.

## 9. Outside this repo (local only, not public)

In the parent folder `Duval pics/`:
- `duval-project-brief.md`: client facts and scope.
- `DUVAL-PROJECT-CONTEXT.md`: private notes; never commit it.
- `dslr/`: clinic photos.
- `_assets-3d/`: raw downloads.
- `_tools/`: screenshot scripts.
- `DUVAL-PROTOTYPES/`: experiments.
