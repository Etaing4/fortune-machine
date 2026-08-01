import type { Fortune, MachineState, PullResult } from "./types";
import { FORTUNES, STANDARD_CATEGORIES } from "./fortunes";

export const RARE_CHANCE = 0.03;
// A1: a rare is guaranteed once this many consecutive pulls dispense no rare.
export const PITY_THRESHOLD = 14;
// A2: once every standard is discovered, the pity threshold tightens so a
// rare lands at latest on every 5th pull.
export const PITY_THRESHOLD_STANDARDS_EXHAUSTED = 4;

/** Uniform random in [0, 1). Injected everywhere for testability. */
export type Rng = () => number;

function pick<T>(items: T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)];
}

export function undiscovered(state: MachineState, rarity: Fortune["rarity"]): Fortune[] {
  return FORTUNES.filter((f) => f.rarity === rarity && !(f.id in state.discovered));
}

/**
 * Choose a standard fortune: equal-weight category pick among categories
 * that still hold undiscovered items, then a uniform pick inside it.
 * Callers guarantee at least one undiscovered standard exists.
 */
function pickStandard(pool: Fortune[], rng: Rng): Fortune {
  const openCategories = STANDARD_CATEGORIES.filter((c) =>
    pool.some((f) => f.category === c)
  );
  const category = pick([...openCategories], rng);
  return pick(pool.filter((f) => f.category === category), rng);
}

/**
 * Decide what a single pull dispenses. Pure: mutates nothing; the caller
 * applies the result with recordPull(). Daily limits are enforced by the
 * caller (the UI disables the lever when no pulls remain).
 *
 * Order of rules:
 *  1. Undiscovered rares remain and the pity counter has reached the
 *     active threshold (14, or 4 once standards are exhausted) -> rare,
 *     guaranteed (A1/A2).
 *  2. Otherwise a 3% roll; success with undiscovered rares remaining -> rare.
 *  3. Otherwise an undiscovered standard while any remain.
 *  4. Standards exhausted but rares remain -> reprint a discovered
 *     standard, ticket labelled ARCHIVE REPRINT (A2).
 *  5. All 115 discovered -> full reprint mode over the whole library.
 */
export function selectFortune(state: MachineState, rng: Rng): PullResult {
  const rares = undiscovered(state, "rare");
  const standards = undiscovered(state, "standard");

  if (rares.length > 0) {
    const threshold =
      standards.length === 0 ? PITY_THRESHOLD_STANDARDS_EXHAUSTED : PITY_THRESHOLD;
    const pityFired = state.pullsSinceRare >= threshold;
    if (pityFired || rng() < RARE_CHANCE) {
      return { fortune: pick(rares, rng), kind: "rare", newDiscovery: true };
    }
    if (standards.length > 0) {
      return { fortune: pickStandard(standards, rng), kind: "standard", newDiscovery: true };
    }
    // A2: only discovered standards are left to print between pity rares.
    const discoveredStandards = FORTUNES.filter(
      (f) => f.rarity === "standard" && f.id in state.discovered
    );
    return { fortune: pick(discoveredStandards, rng), kind: "archive-reprint", newDiscovery: false };
  }

  if (standards.length > 0) {
    return { fortune: pickStandard(standards, rng), kind: "standard", newDiscovery: true };
  }

  // Full reprint mode: the collection is complete; anything may repeat.
  const fortune = pick(FORTUNES, rng);
  return { fortune, kind: "archive-reprint", newDiscovery: false };
}

/** Apply a pull result to state. Returns a new state object. */
export function recordPull(state: MachineState, result: PullResult, now: Date): MachineState {
  const discovered = result.newDiscovery
    ? { ...state.discovered, [result.fortune.id]: now.toISOString() }
    : state.discovered;
  const dispensedRare = result.fortune.rarity === "rare";
  return {
    ...state,
    totalPulls: state.totalPulls + 1,
    pullsToday: state.pullsToday + 1,
    pullsSinceRare: dispensedRare ? 0 : state.pullsSinceRare + 1,
    discovered,
    lastFortuneId: result.fortune.id
  };
}

/** Convenience used by the UI: one eligible pull, start to finish. */
export function performPull(
  state: MachineState,
  rng: Rng,
  now: Date
): { state: MachineState; result: PullResult } {
  const result = selectFortune(state, rng);
  return { state: recordPull(state, result, now), result };
}
