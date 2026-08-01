export type FortuneCategory =
  | "ominous"
  | "exciting"
  | "practical"
  | "strange"
  | "defiant"
  | "rare";

export type Fortune = {
  id: string;
  category: FortuneCategory;
  text: string;
  rarity: "standard" | "rare";
  minStandardDiscoveries?: number;
  trigger?: "first-visit" | "night" | "seven-day-streak";
};

export type MachineState = {
  schemaVersion: 1;
  machineId: string;
  firstVisitAt: string;
  lastVisitAt: string;
  visitCount: number;
  totalPulls: number;
  pullDay: string;
  pullsToday: number;
  pullsSinceRare: number;
  discovered: Record<string, string>;
  lastFortuneId: string | null;
  lastContextLineDate: string | null;
  unlockedSecrets: string[];
};

/** How the ticket for a pull should be labelled. */
export type TicketKind = "standard" | "rare" | "archive-reprint";

export type PullResult = {
  fortune: Fortune;
  kind: TicketKind;
  /** True when this fortune was not previously in the collection. */
  newDiscovery: boolean;
};
