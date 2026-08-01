# Intentionally Not Implemented in v1

Per brief section 11.5 — optional Phase 1.1 / Phase 2 work deliberately
deferred, plus operator-parked ideas. None of these block launch.

## Phase 1.1 (optional after core is stable)

- **Time-based fortunes** (local-clock lines such as a 3:17 AM entry).
  The `trigger` field exists in the content schema, so these can ship as
  data + one selection-rule addition.
- **Seven-day streak acknowledgement** (celebratory, no penalty for
  missing a day).
- **Glitch day** — deterministic once-per-local-month cosmetic variation
  derived from `machineId`, with a reduced-motion fallback.
- **Active fortunes** — harmless reversible visual details on specific
  tickets.

## Phase 2 (requires a designed narrative pass first)

- Narrative fortunes unlocked at 50 standard discoveries.
- The discoverable cosmetic-theme interaction at 80 standard discoveries.
- Any suggestion of the machine's fuller history.

## Operator-parked (directive A4)

- **Museum of Small Hours easter egg** — an existing single-file HTML
  site ("Museum of Small Hours") will later be hidden inside the machine
  as a discoverable room. Parked by operator instruction; no
  implementation in v1. Natural future seam: a second, subtler visual
  secret on the cabinet that opens the museum as a distinct "room"
  (same no-backend rules would apply).

## Also consciously omitted

- Downloadable ticket **image** — `Keep this fortune` copies plain text;
  the image is a progressive enhancement per brief 7/Phase 1.
- No-JS fallback message beyond the `<noscript>` line (brief marks a
  fuller fallback optional).
- Service worker / offline caching — not requested; the bundle is ~13 KB
  gzipped and static hosting handles it.
