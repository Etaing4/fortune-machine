import type { MachineState } from "./types";

export const STORAGE_KEY = "engtaing.fortune-machine.v1";
export const PULLS_PER_DAY = 3;

/** Local calendar date as YYYY-MM-DD for the given moment. */
export function localDay(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // Non-cryptographic fallback; the id only namespaces one browser's game.
  let s = "";
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export function freshState(now: Date): MachineState {
  return {
    schemaVersion: 1,
    machineId: uuid(),
    firstVisitAt: now.toISOString(),
    lastVisitAt: now.toISOString(),
    visitCount: 1,
    totalPulls: 0,
    pullDay: localDay(now),
    pullsToday: 0,
    pullsSinceRare: 0,
    discovered: {},
    lastFortuneId: null,
    lastContextLineDate: null,
    unlockedSecrets: []
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Coerce anything found in storage into a valid MachineState, preserving
 * whatever is salvageable. Unknown shapes fall back to a fresh state;
 * older/partial shapes are migrated field by field. Never throws.
 */
export function migrateState(raw: unknown, now: Date): MachineState {
  const fresh = freshState(now);
  if (!isRecord(raw)) return fresh;

  const str = (v: unknown, fallback: string): string =>
    typeof v === "string" && v.length > 0 ? v : fallback;
  const num = (v: unknown, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;

  const discovered: Record<string, string> = {};
  if (isRecord(raw.discovered)) {
    for (const [id, at] of Object.entries(raw.discovered)) {
      if (typeof at === "string") discovered[id] = at;
    }
  }

  const secrets = Array.isArray(raw.unlockedSecrets)
    ? raw.unlockedSecrets.filter((s): s is string => typeof s === "string")
    : [];

  return {
    schemaVersion: 1,
    machineId: str(raw.machineId, fresh.machineId),
    firstVisitAt: str(raw.firstVisitAt, fresh.firstVisitAt),
    lastVisitAt: str(raw.lastVisitAt, fresh.lastVisitAt),
    visitCount: num(raw.visitCount, 1),
    totalPulls: num(raw.totalPulls, Object.keys(discovered).length),
    pullDay: str(raw.pullDay, fresh.pullDay),
    pullsToday: num(raw.pullsToday, 0),
    // Absent in pre-pity states (schema additions); safe default is 0.
    pullsSinceRare: num(raw.pullsSinceRare, 0),
    discovered,
    lastFortuneId: typeof raw.lastFortuneId === "string" ? raw.lastFortuneId : null,
    lastContextLineDate:
      typeof raw.lastContextLineDate === "string" ? raw.lastContextLineDate : null,
    unlockedSecrets: secrets
  };
}

/** Reset the daily pull counter when the local date has changed. */
export function applyDailyReset(state: MachineState, now: Date): MachineState {
  const today = localDay(now);
  if (state.pullDay === today) return state;
  return { ...state, pullDay: today, pullsToday: 0 };
}

export function pullsRemaining(state: MachineState, now: Date): number {
  const s = applyDailyReset(state, now);
  return Math.max(0, PULLS_PER_DAY - s.pullsToday);
}

export interface StateStore {
  load(now: Date): MachineState;
  save(state: MachineState): void;
  clear(): void;
}

/**
 * localStorage-backed store. Every failure path (missing key, corrupt
 * JSON, blocked storage) resolves to a playable state.
 */
export function createLocalStore(storage: Storage): StateStore {
  return {
    load(now: Date): MachineState {
      let raw: string | null = null;
      try {
        raw = storage.getItem(STORAGE_KEY);
      } catch {
        return freshState(now);
      }
      if (raw === null) return freshState(now);
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return freshState(now);
      }
      return applyDailyReset(migrateState(parsed, now), now);
    },
    save(state: MachineState): void {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Private browsing or full quota: play on without persistence.
      }
    },
    clear(): void {
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // Nothing to do; the state object in memory is reset by the caller.
      }
    }
  };
}
