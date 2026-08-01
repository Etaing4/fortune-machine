import { describe, it, expect } from "vitest";
import {
  freshState,
  migrateState,
  applyDailyReset,
  pullsRemaining,
  createLocalStore,
  localDay,
  STORAGE_KEY,
  PULLS_PER_DAY
} from "../src/state";

const NOW = new Date("2026-08-01T12:00:00");

function mockStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, v)
  };
}

describe("localDay", () => {
  it("formats the local date as YYYY-MM-DD", () => {
    expect(localDay(new Date(2026, 7, 1, 23, 59))).toBe("2026-08-01");
    expect(localDay(new Date(2026, 0, 5, 0, 0))).toBe("2026-01-05");
  });
});

describe("daily reset", () => {
  it("resets pullsToday when the local date changes", () => {
    const yesterday = { ...freshState(NOW), pullDay: "2026-07-31", pullsToday: 3 };
    const reset = applyDailyReset(yesterday, NOW);
    expect(reset.pullsToday).toBe(0);
    expect(reset.pullDay).toBe("2026-08-01");
  });

  it("leaves same-day state untouched", () => {
    const today = { ...freshState(NOW), pullsToday: 2 };
    expect(applyDailyReset(today, NOW)).toBe(today);
  });

  it("restores the full daily allowance across midnight", () => {
    const spent = { ...freshState(NOW), pullsToday: PULLS_PER_DAY };
    expect(pullsRemaining(spent, NOW)).toBe(0);
    const nextDay = new Date("2026-08-02T00:00:01");
    expect(pullsRemaining(spent, nextDay)).toBe(PULLS_PER_DAY);
  });

  it("preserves the collection across a reset", () => {
    const s = {
      ...freshState(NOW),
      pullDay: "2026-07-31",
      pullsToday: 3,
      discovered: { "ominous-01": NOW.toISOString() }
    };
    const reset = applyDailyReset(s, NOW);
    expect(reset.discovered).toEqual(s.discovered);
    expect(reset.totalPulls).toBe(s.totalPulls);
  });
});

describe("state recovery", () => {
  it("missing state yields a fresh, playable state", () => {
    const store = createLocalStore(mockStorage());
    const s = store.load(NOW);
    expect(s.schemaVersion).toBe(1);
    expect(s.pullsToday).toBe(0);
    expect(Object.keys(s.discovered)).toHaveLength(0);
  });

  it("corrupt JSON yields a fresh state instead of throwing", () => {
    const store = createLocalStore(mockStorage({ [STORAGE_KEY]: "{not json%%" }));
    expect(() => store.load(NOW)).not.toThrow();
    expect(store.load(NOW).schemaVersion).toBe(1);
  });

  it("non-object JSON yields a fresh state", () => {
    for (const bad of ['"a string"', "42", "[1,2,3]", "null", "true"]) {
      const store = createLocalStore(mockStorage({ [STORAGE_KEY]: bad }));
      expect(store.load(NOW).schemaVersion).toBe(1);
    }
  });

  it("migrates an older state without pullsSinceRare, preserving the collection", () => {
    const older = {
      schemaVersion: 1,
      machineId: "11111111-2222-3333-4444-555555555555",
      firstVisitAt: "2026-07-20T08:00:00.000Z",
      lastVisitAt: "2026-07-30T08:00:00.000Z",
      visitCount: 9,
      totalPulls: 21,
      pullDay: "2026-07-30",
      pullsToday: 2,
      discovered: {
        "ominous-01": "2026-07-20T08:01:00.000Z",
        "rare-03": "2026-07-25T08:01:00.000Z"
      },
      lastFortuneId: "rare-03",
      lastContextLineDate: "2026-07-30",
      unlockedSecrets: ["easter-egg-01"]
    };
    const migrated = migrateState(older, NOW);
    expect(migrated.pullsSinceRare).toBe(0);
    expect(migrated.discovered).toEqual(older.discovered);
    expect(migrated.machineId).toBe(older.machineId);
    expect(migrated.visitCount).toBe(9);
    expect(migrated.unlockedSecrets).toEqual(["easter-egg-01"]);
  });

  it("coerces damaged fields instead of failing", () => {
    const mangled = {
      machineId: 12345,
      visitCount: "many",
      totalPulls: -8,
      pullsSinceRare: Number.NaN,
      discovered: { "ominous-01": "2026-07-20T08:01:00.000Z", "bad-entry": 77 },
      unlockedSecrets: "not-an-array",
      lastFortuneId: null
    };
    const migrated = migrateState(mangled, NOW);
    expect(typeof migrated.machineId).toBe("string");
    expect(migrated.visitCount).toBe(1);
    expect(migrated.totalPulls).toBeGreaterThanOrEqual(0);
    expect(migrated.pullsSinceRare).toBe(0);
    expect(migrated.discovered).toEqual({ "ominous-01": "2026-07-20T08:01:00.000Z" });
    expect(migrated.unlockedSecrets).toEqual([]);
  });

  it("throwing storage never breaks load or save", () => {
    const broken: Storage = {
      length: 0,
      clear: () => {
        throw new Error("blocked");
      },
      getItem: () => {
        throw new Error("blocked");
      },
      key: () => null,
      removeItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      }
    };
    const store = createLocalStore(broken);
    expect(() => store.save(store.load(NOW))).not.toThrow();
    expect(() => store.clear()).not.toThrow();
  });

  it("round-trips state through storage", () => {
    const storage = mockStorage();
    const store = createLocalStore(storage);
    const s = {
      ...freshState(NOW),
      totalPulls: 4,
      pullsSinceRare: 4,
      discovered: { "strange-07": NOW.toISOString() }
    };
    store.save(s);
    const loaded = store.load(NOW);
    expect(loaded).toEqual(s);
  });

  it("applies the daily reset during load", () => {
    const storage = mockStorage();
    const store = createLocalStore(storage);
    store.save({ ...freshState(NOW), pullDay: "2026-07-31", pullsToday: 3 });
    const loaded = store.load(NOW);
    expect(loaded.pullsToday).toBe(0);
    expect(loaded.pullDay).toBe("2026-08-01");
  });
});
