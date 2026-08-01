import { describe, it, expect } from "vitest";
import { FORTUNES } from "../src/fortunes";
import { freshState } from "../src/state";
import {
  selectFortune,
  performPull,
  recordPull,
  PITY_THRESHOLD,
  PITY_THRESHOLD_STANDARDS_EXHAUSTED,
  RARE_CHANCE
} from "../src/selection";
import type { MachineState } from "../src/types";

const NOW = new Date("2026-08-01T12:00:00");

/** rng that never wins the 3% roll and picks deterministically. */
const neverRare = () => 0.99;
/** rng that always wins the 3% roll. */
const alwaysRare = () => 0.0;

function stateWithDiscovered(ids: string[], overrides: Partial<MachineState> = {}): MachineState {
  const s = freshState(NOW);
  for (const id of ids) s.discovered[id] = NOW.toISOString();
  return { ...s, ...overrides };
}

const allStandardIds = FORTUNES.filter((f) => f.rarity === "standard").map((f) => f.id);
const allRareIds = FORTUNES.filter((f) => f.rarity === "rare").map((f) => f.id);

describe("3% rare roll", () => {
  it("dispenses an undiscovered rare when the roll succeeds", () => {
    const result = selectFortune(freshState(NOW), alwaysRare);
    expect(result.kind).toBe("rare");
    expect(result.fortune.rarity).toBe("rare");
    expect(result.newDiscovery).toBe(true);
  });

  it("dispenses an undiscovered standard when the roll fails", () => {
    const result = selectFortune(freshState(NOW), neverRare);
    expect(result.kind).toBe("standard");
    expect(result.fortune.rarity).toBe("standard");
    expect(result.newDiscovery).toBe(true);
  });

  it("uses a strict 3% boundary", () => {
    const just = () => RARE_CHANCE - 0.0001;
    const justNot = () => RARE_CHANCE;
    expect(selectFortune(freshState(NOW), just).kind).toBe("rare");
    expect(selectFortune(freshState(NOW), justNot).kind).toBe("standard");
  });
});

describe("A1 pity timer (threshold 14)", () => {
  it("guarantees a rare once pullsSinceRare reaches the threshold", () => {
    const state = stateWithDiscovered([], { pullsSinceRare: PITY_THRESHOLD });
    const result = selectFortune(state, neverRare);
    expect(result.kind).toBe("rare");
  });

  it("does not fire below the threshold", () => {
    const state = stateWithDiscovered([], { pullsSinceRare: PITY_THRESHOLD - 1 });
    const result = selectFortune(state, neverRare);
    expect(result.kind).toBe("standard");
  });

  it("resets the counter on any dispensed rare and increments otherwise", () => {
    let state = stateWithDiscovered([], { pullsSinceRare: 5 });
    const standard = selectFortune(state, neverRare);
    state = recordPull(state, standard, NOW);
    expect(state.pullsSinceRare).toBe(6);

    const primed = { ...state, pullsSinceRare: PITY_THRESHOLD };
    const rare = selectFortune(primed, neverRare);
    expect(rare.kind).toBe("rare");
    state = recordPull(primed, rare, NOW);
    expect(state.pullsSinceRare).toBe(0);
  });

  it("never lets more than 14 consecutive non-rare pulls pass while rares remain", () => {
    let state = freshState(NOW);
    let gap = 0;
    const gaps: number[] = [];
    // Daily limits are a UI concern; the engine is exercised directly.
    // 200 pulls covers the worst case: ~15 pulls per rare at threshold 14
    // while standards last, then every 5th pull once they are exhausted.
    for (let i = 0; i < 200 && Object.keys(state.discovered).length < FORTUNES.length; i++) {
      const { state: next, result } = performPull(state, neverRare, NOW);
      state = next;
      if (result.fortune.rarity === "rare") {
        gaps.push(gap);
        gap = 0;
      } else {
        gap++;
      }
    }
    expect(Math.max(...gaps)).toBeLessThanOrEqual(PITY_THRESHOLD);
    expect(allRareIds.every((id) => id in state.discovered)).toBe(true);
  });
});

describe("A2 standards-exhausted phase (threshold 4)", () => {
  const base = () => stateWithDiscovered(allStandardIds, { pullsSinceRare: 0 });

  it("fires the pity at the lowered threshold", () => {
    const state = { ...base(), pullsSinceRare: PITY_THRESHOLD_STANDARDS_EXHAUSTED };
    const result = selectFortune(state, neverRare);
    expect(result.kind).toBe("rare");
    expect(result.newDiscovery).toBe(true);
  });

  it("below the lowered threshold, reprints a discovered standard as ARCHIVE REPRINT", () => {
    const state = { ...base(), pullsSinceRare: PITY_THRESHOLD_STANDARDS_EXHAUSTED - 1 };
    const result = selectFortune(state, neverRare);
    expect(result.kind).toBe("archive-reprint");
    expect(result.fortune.rarity).toBe("standard");
    expect(result.newDiscovery).toBe(false);
    expect(result.fortune.id in state.discovered).toBe(true);
  });

  it("guarantees a rare at latest every 5th pull until rares run out", () => {
    let state = base();
    let gap = 0;
    const gaps: number[] = [];
    for (let i = 0; i < 90; i++) {
      const rares = allRareIds.filter((id) => !(id in state.discovered));
      if (rares.length === 0) break;
      const { state: next, result } = performPull(state, neverRare, NOW);
      state = next;
      if (result.fortune.rarity === "rare") {
        expect(result.newDiscovery).toBe(true);
        gaps.push(gap);
        gap = 0;
      } else {
        expect(result.kind).toBe("archive-reprint");
        gap++;
      }
    }
    expect(gaps.length).toBeGreaterThan(0);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(PITY_THRESHOLD_STANDARDS_EXHAUSTED);
    expect(allRareIds.every((id) => id in state.discovered)).toBe(true);
  });
});

describe("no-duplicate selection", () => {
  it("never repeats a fortune except as a labelled ARCHIVE REPRINT (A2)", () => {
    // Under A1/A2 a run to full completion legitimately includes reprints
    // once standards are exhausted, so the invariant is: every discovery
    // is unique, and every repeat is explicitly labelled as a reprint.
    let state = freshState(NOW);
    const seen = new Set<string>();
    let guard = 0;
    while (Object.keys(state.discovered).length < FORTUNES.length && guard++ < 500) {
      const { state: next, result } = performPull(state, Math.random, NOW);
      state = next;
      if (seen.has(result.fortune.id)) {
        expect(result.kind).toBe("archive-reprint");
        expect(result.newDiscovery).toBe(false);
      } else {
        expect(result.newDiscovery).toBe(true);
        seen.add(result.fortune.id);
      }
    }
    expect(seen.size).toBe(FORTUNES.length);
  });

  it("dispenses 100 unique standards in the first 100 non-rare pulls", () => {
    let state = freshState(NOW);
    const seenStandards = new Set<string>();
    while (seenStandards.size < 100) {
      const { state: next, result } = performPull(state, neverRare, NOW);
      state = next;
      if (result.fortune.rarity === "standard") {
        expect(result.kind).toBe("standard");
        expect(seenStandards.has(result.fortune.id)).toBe(false);
        seenStandards.add(result.fortune.id);
      }
    }
    expect(seenStandards.size).toBe(100);
  });

  it("reselects among remaining categories when one empties", () => {
    // Everything except two practical fortunes is discovered (rares included).
    const remaining = ["practical-01", "practical-02"];
    const discovered = FORTUNES.map((f) => f.id).filter((id) => !remaining.includes(id));
    let state = stateWithDiscovered(discovered);
    const got = new Set<string>();
    for (let i = 0; i < 2; i++) {
      const { state: next, result } = performPull(state, neverRare, NOW);
      state = next;
      expect(result.newDiscovery).toBe(true);
      got.add(result.fortune.id);
    }
    expect([...got].sort()).toEqual(remaining);
  });

  it("enters full reprint mode only after all 115 are discovered", () => {
    const state = stateWithDiscovered(FORTUNES.map((f) => f.id));
    const result = selectFortune(state, neverRare);
    expect(result.kind).toBe("archive-reprint");
    expect(result.newDiscovery).toBe(false);
  });
});
