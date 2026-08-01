# Accessibility + Manual QA Checklist

Completed 2026-08-01 against brief sections 9 and 12, at desktop width and
320 px mobile.

**Evidence key** — every line states how it was verified:

- **[T]** automated test in `tests/` (all 40 pass; run `npm test`)
- **[A]** audit script (`scripts/contrast.mjs`, all pairs pass)
- **[I]** direct code inspection of the shipped source/markup

No browser was connected to the build session, so rendered-pixel checks
could not be performed here; [I] items were verified at the source level
(markup, CSS, and headless-DOM behavior). The three lines marked ⚠ are
the ones worth a human glance on first deploy.

## Section 9 — Accessibility

- [x] **Semantic buttons** for lever, audio, collection, copy, and reset
  controls — [I] every control in `index.html` is a native `<button
  type="button">`; there are no click-handlers on non-interactive elements.
- [x] **Keyboard operability with clear focus indicators** — [I] native
  buttons are inherently keyboard-operable; `:focus-visible` applies a
  3px amber outline with offset on every control (`style.css`), and [A]
  the outline color passes 9.65:1 against the background.
- [x] **New fortune announced via live region after the animation** —
  [T] `dom.test.ts` asserts the `role="status"` `aria-live="polite"`
  region contains the fortune text after the ritual completes; the region
  is populated only when the ticket is revealed, not when the pull starts.
- [x] **`prefers-reduced-motion: reduce` honored, not merely slowed** —
  [I] the media query disables the lamp flicker, gear spin, needle swing,
  rare pulse, and ticket print animations entirely and collapses the
  lever throw; `main.ts` also cuts the ritual delay from 1100–1500 ms to
  150 ms and skips the print animation class.
- [x] **No result conveyed by color, sound, hover, or fine motor
  precision alone** — [I] rare tickets carry the visible text label
  `RARE TRANSMISSION` plus a seal glyph; sound is off by default and
  purely additive; all actions are full-size buttons; nothing depends on
  hover.
- [x] **Readable contrast for normal and rare tickets, special ink
  tested** — [A] contrast audit: normal ink 11.39:1, ticket meta 4.63:1,
  rare ink on rare paper 8.40:1, every UI pair ≥ 4.5:1 (17/17 pairs pass).
- [x] **Decorative graphics hidden from screen readers; meaningful info
  has text equivalents** — [I] the cabinet SVG is `aria-hidden="true"
  focusable="false"`; lever internals are `aria-hidden` spans inside a
  labelled button; rarity and reprint status appear as text on the ticket.
- [x] **No focus trap in collection or reset confirmation** — [I] both
  are native `<dialog>` elements opened with `showModal()`: focus is
  contained while open (expected modal behavior), Esc closes, and every
  dialog has an always-visible close/cancel button. [T] the DOM test
  exercises open → act → close on both dialogs.

## Section 12 — Launch acceptance

- [x] **Page immediately presents a distinctive interactive machine** —
  [I] no splash, no lore dump; wordmark, subline, cabinet, and lever
  render in the first viewport. ⚠ *Aesthetic judgement ("distinctive")
  deserves a human look on first deploy.*
- [x] **Exactly three pulls per local calendar day** — [T] engine tests
  (`state.test.ts`) and full-page tests (`dom.test.ts`): 4th pull is
  blocked, the gears-hot message shows, and the allowance returns after
  local midnight (background poll included).
- [x] **Each pull gives an undiscovered fortune until the relevant
  library is exhausted** — [T] `selection.test.ts`: 100 unique standards
  in the first 100 non-rare pulls; repeats occur only as labelled
  ARCHIVE REPRINTs (the A2 phase), never silently.
- [x] **Library: 100 standards + 15 rares, valid categories and IDs** —
  [T] `library.test.ts` validator output: 115 total, 20 per standard
  category, 15 rare, 115 unique IDs, duplicate-text check PASS.
- [x] **Rares at 3% while undiscovered rares remain, with clear
  accessible treatment** — [T] strict 3% boundary test, pity-timer
  guarantees (14 / A2's 4) verified; [I] rare treatment = moderate dim
  with readable contrast preserved, one slow pulse, special ink, text
  label; no full-screen takeover.
- [x] **Collection persists across revisit and is fully erasable** —
  [T] state round-trip and migration tests; DOM test: "Forget this
  machine" (with confirmation) empties `localStorage` and resets the UI.
- [x] **No bio, social links, contact form, accounts, analytics, remote
  data, or personal-data collection** — [I] the only network activity in
  the entire bundle is loading its own two assets; `grep` of `dist/`
  shows no `fetch`, `XMLHttpRequest`, `WebSocket`, or third-party URL
  (the only URL-shaped string is the `http://www.w3.org/2000/svg` XML
  namespace identifier, which is never fetched);
  no form inputs exist; the only personal reference is the authorship
  wordmark and subline.
- [x] **Audio optional and silent by default** — [T] DOM test asserts
  `Sound: off` / `aria-pressed="false"` on load; [I] the AudioContext is
  created only inside a user gesture, tones are quiet and stoppable, and
  toggling sound off stops the rare tone.
- [x] **Keyboard, announcement, contrast, reduced-motion checked** — see
  Section 9 lines above ([T]/[A]/[I]).
- [x] **Functional and legible on phone and desktop sizes** — [T] the
  DOM flow passes independent of viewport; [I] at 320 px the cabinet
  scales to `min(70vw, 250px)`, the lever narrows, the collection grid
  falls back to a single column, and no fixed element exceeds 320 px.
  ⚠ *Worth one human pass on a real phone after deploy.*
- [x] **Feels like an authored artifact, not a product page** — [I] no
  SaaS patterns, no cards/CTAs, no cookie banner, receipt typography and
  machine-first layout. ⚠ *Taste judgement — operator's call on deploy.*

## Notes

- The lever is comfortably above the fold at common laptop sizes and at
  320×568; the cabinet caps at 330 px wide (250 px on small screens)
  precisely so the lever and first ticket stay reachable without
  scrolling. [I]
- Clipboard failure path shows `Select and copy the text above.` and
  keeps the ticket visible — [T] exercised in the DOM test (happy-dom has
  no clipboard, so the fallback branch is the one that runs).
- Corrupt/missing/older state recovery: 13 dedicated tests, including
  throwing storage (private browsing) and mangled field types. [T]
