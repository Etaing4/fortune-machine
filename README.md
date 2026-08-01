# The Eng Taing Fortune Machine

A machine that gives useful guidance of questionable origin. Single-page,
fully static, browser-local — no backend, no accounts, no analytics, no
external requests of any kind.

## Local development

Requires Node 20+ (any recent Node works; the hub runs everything through
`node:22-alpine` in Docker):

```
npm install
npm run dev        # Vite dev server with hot reload
npm test           # full test suite (engine + DOM + library validation)
npm run validate   # library validation only, prints the count report
npm run build      # type-check + production build into dist/
npm run preview    # serve the dist/ build locally
```

Without local Node, the hub pattern is:

```
docker run --rm -u 1000:1000 -e HOME=/tmp -v "$PWD":/app -w /app node:22-alpine npm test
```

Any static file server can preview `dist/` (e.g.
`python3 -m http.server 8791 --bind 127.0.0.1` from inside `dist/`).

## Deployment assumptions

The site is a plain static bundle. Deploy by uploading `dist/` to any
static host; the intended target is Cloudflare Pages, deployed manually
by the operator (build command `npm run build`, output directory `dist`).
Relative asset paths are used (`base: "./"`), so it works from a
subdirectory or a bare domain alike.

There are zero client-side analytics in this site, by design. The
operator can view server-side traffic in the Cloudflare dashboard with no
changes to the site.

## Where the content lives

- **Fortunes (all 115):** [src/fortunes.ts](src/fortunes.ts). Edit copy
  there. IDs are stable and must never be reused for different text once
  shipped — collections store IDs, not text.
- **Interface copy:** [index.html](index.html) and small strings in
  [src/main.ts](src/main.ts).
- **Palette / art constants:** CSS variables at the top of
  [src/style.css](src/style.css); the cabinet illustration is inline SVG
  in `index.html`.

Library rules (100 standards in five categories of 20, 15 rares, sentence
and word limits, no duplicate text, no exclamation marks) are enforced by
`npm run validate` and in every `npm test` run.

## Game rules implemented

- Three pulls per local calendar day; reset at the visitor's local
  midnight, computed entirely in-browser.
- 3% rare roll per pull, plus a pity timer: an undiscovered rare is
  guaranteed once 14 consecutive pulls dispense no rare (threshold drops
  to 4 once all 100 standards are discovered; non-rare pulls in that
  phase reprint a discovered standard, labelled ARCHIVE REPRINT).
- No duplicates while undiscovered fortunes remain in the active pools;
  full reprint mode only after all 115 are discovered.
- State lives in `localStorage` under `engtaing.fortune-machine.v1`;
  corrupt, missing, or older state fails safely to a playable state.

## Resetting local state during testing

Either use the in-game control (**The Archive → Forget this machine**),
or from the browser console:

```js
localStorage.removeItem("engtaing.fortune-machine.v1")
```

then reload. To inspect current state:

```js
JSON.parse(localStorage.getItem("engtaing.fortune-machine.v1"))
```

## Privacy model

`localStorage` only. No cookies, no network calls, no fonts fetched
remotely, no location/camera/microphone access, no free-text input. The
page states "Progress is stored only in this browser," and the reset
control deletes everything the site ever stored.

## Repository layout

```
index.html            page shell, cabinet SVG, dialogs
src/main.ts           UI wiring, pull ritual, collection, reset
src/selection.ts      pull engine: 3% roll, pity timer, reprint phases
src/state.ts          state schema, persistence, migration, daily reset
src/fortunes.ts       the 115-fortune library
src/validateLibrary.ts library validation used by tests
src/audio.ts          Web Audio rattle + rare hum (opt-in, synthesized)
src/style.css         palette, cabinet, ticket, collection, motion
tests/                engine, state-recovery, DOM-flow, library tests
scripts/contrast.mjs  WCAG contrast audit for the palette
docs/                 QA checklist and intentionally-deferred work
```
