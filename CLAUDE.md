# The Eng Taing Fortune Machine

Single-page, fully static, browser-local fortune dispenser. Vite +
TypeScript + Vitest, no framework, no backend, no dependencies at runtime.
`README.md` covers usage and repository layout; this file covers the rules
that are easy to break.

## Commands

```
npm install
npm test           # 40 tests: engine, state recovery, DOM flow, library
npm run validate   # library validation only, prints the count report
npm run build      # tsc --noEmit && vite build -> dist/
npm run dev        # Vite dev server
node scripts/contrast.mjs   # WCAG audit of the palette, 17 pairs
```

`npm test` and `node scripts/contrast.mjs` must both pass before any
commit that touches `src/`. The contrast audit is not wired into
`npm test` — run it separately whenever `src/style.css` colors change.

## Hard constraints

These are product requirements, not preferences. Tests enforce most of
them; the rest are on you.

**Fortune IDs are permanent.** Collections persist as IDs in
`localStorage`, so reusing an ID for different text silently rewrites
what a visitor already discovered. Edit the copy at an existing ID only
to fix a typo. New content gets a new ID. Never renumber.

**Zero network requests.** The bundle loads its own two assets and
nothing else — no fetch, no XHR, no WebSocket, no remote fonts, no
analytics, no CDN, no error reporting. This is the site's stated privacy
promise ("Progress is stored only in this browser"), and QA verifies it by
grepping `dist/`. Anything that adds a request breaks the promise.

**No personal data, no free-text input.** No forms, no accounts, no
cookies, no location/camera/microphone. `localStorage` under
`engtaing.fortune-machine.v1` is the entire storage surface, and
"Forget this machine" must keep deleting all of it.

**`dist/` is committed.** It is tracked in git, not ignored. After
changing anything under `src/` or `index.html`, run `npm run build` and
commit the rebuilt `dist/` alongside the source, or the deployed bundle
drifts from the code.

## Library rules (`src/fortunes.ts`)

Enforced by `src/validateLibrary.ts` on every test run:

- Exactly 100 standards — 20 each in `ominous`, `exciting`, `practical`,
  `strange`, `defiant` — plus exactly 15 rares.
- IDs match `^[a-z]+-\d{2}$` and are unique; `rarity` must agree with
  `category` (`rare` category ⇔ `rare` rarity).
- **No exclamation marks anywhere.** The machine's voice is dry.
- Standards: ≤ 2 sentences, ≤ 24 words. Rares: ≤ 3 sentences, ≤ 40 words.
- No duplicate text after normalization (lowercased, punctuation stripped).

## Selection engine (`src/selection.ts`)

`selectFortune` is pure — it mutates nothing and takes an injected `Rng`
so tests are deterministic. `recordPull` returns a new state object.
Keep both pure; the UI applies results.

Rule order, which the tests pin precisely:

1. Undiscovered rares remain **and** `pullsSinceRare` has hit the active
   pity threshold → guaranteed rare. Threshold is 14 normally, tightening
   to 4 once all standards are discovered.
2. Otherwise a 3% roll; success with rares remaining → rare.
3. Otherwise an undiscovered standard, chosen by equal-weight category
   pick among categories that still hold undiscovered items.
4. Standards exhausted, rares remain → reprint a discovered standard,
   labelled `ARCHIVE REPRINT`.
5. All 115 discovered → full reprint mode over the whole library.

Repeats are never silent: anything already seen prints as a labelled
reprint. Three pulls per local calendar day, reset at the visitor's local
midnight.

## State (`src/state.ts`)

`migrateState` must **never throw** and must always return a playable
state. Every failure path — missing key, corrupt JSON, mangled field
types, storage blocked by private browsing, quota exceeded — resolves to
a valid state, preserving whatever was salvageable. 13 tests cover this;
adding a field means giving it a safe default for states written before
it existed.

## Accessibility

`docs/QA-CHECKLIST.md` records how each requirement was verified. Keep
these intact: native `<button>` for every control (no click handlers on
non-interactive elements), `:focus-visible` outlines, the `role="status"`
live region announcing the fortune after the reveal, and
`prefers-reduced-motion` genuinely disabling animation rather than
slowing it. No result may be conveyed by color, sound, or hover alone —
rares carry a visible `RARE TRANSMISSION` text label. Audio is opt-in and
silent by default; the `AudioContext` is created only inside a user
gesture.

## Scope

`docs/NOT-IMPLEMENTED.md` lists deliberately deferred work (time-based
fortunes, streak acknowledgement, glitch day, Phase 2 narrative content,
the parked Museum of Small Hours easter egg). Treat it as a decision
record — don't implement those without being asked.
