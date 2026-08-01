import type { Fortune } from "./types";
import { STANDARD_CATEGORIES } from "./fortunes";

// Build/test-time validation of the fortune library (brief section 5.5):
// counts, stable unique IDs, category totals, sentence/length limits, no
// exclamation marks, and no duplicated or near-duplicated text.

export type LibraryReport = {
  ok: boolean;
  errors: string[];
  total: number;
  standardCount: number;
  rareCount: number;
  categoryCounts: Record<string, number>;
};

const EXPECTED_PER_CATEGORY = 20;
const EXPECTED_RARES = 15;
const MAX_SENTENCES_STANDARD = 2;
const MAX_SENTENCES_RARE = 3;
const MAX_WORDS_STANDARD = 24;
const MAX_WORDS_RARE = 40;

function sentenceCount(text: string): number {
  return text.split(/[.?]+/).map((s) => s.trim()).filter(Boolean).length;
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

export function validateLibrary(fortunes: Fortune[]): LibraryReport {
  const errors: string[] = [];

  const ids = new Set<string>();
  for (const f of fortunes) {
    if (ids.has(f.id)) errors.push(`duplicate id: ${f.id}`);
    ids.add(f.id);
    if (!/^[a-z]+-\d{2}$/.test(f.id)) errors.push(`malformed id: ${f.id}`);
    const expectedRarity = f.category === "rare" ? "rare" : "standard";
    if (f.rarity !== expectedRarity) {
      errors.push(`${f.id}: rarity "${f.rarity}" does not match category "${f.category}"`);
    }
    if (f.text.includes("!")) errors.push(`${f.id}: contains an exclamation mark`);
    if (f.text.trim() !== f.text || f.text.length === 0) {
      errors.push(`${f.id}: empty or untrimmed text`);
    }
    const maxS = f.rarity === "rare" ? MAX_SENTENCES_RARE : MAX_SENTENCES_STANDARD;
    const maxW = f.rarity === "rare" ? MAX_WORDS_RARE : MAX_WORDS_STANDARD;
    const s = sentenceCount(f.text);
    const w = wordCount(f.text);
    if (s > maxS) errors.push(`${f.id}: ${s} sentences (max ${maxS})`);
    if (w > maxW) errors.push(`${f.id}: ${w} words (max ${maxW})`);
  }

  const seenText = new Map<string, string>();
  for (const f of fortunes) {
    const key = normalize(f.text);
    const prior = seenText.get(key);
    if (prior) errors.push(`duplicate text: ${prior} / ${f.id}`);
    seenText.set(key, f.id);
  }

  const categoryCounts: Record<string, number> = {};
  for (const f of fortunes) {
    categoryCounts[f.category] = (categoryCounts[f.category] ?? 0) + 1;
  }
  for (const c of STANDARD_CATEGORIES) {
    if ((categoryCounts[c] ?? 0) !== EXPECTED_PER_CATEGORY) {
      errors.push(`category ${c}: ${categoryCounts[c] ?? 0} fortunes (expected ${EXPECTED_PER_CATEGORY})`);
    }
  }
  if ((categoryCounts["rare"] ?? 0) !== EXPECTED_RARES) {
    errors.push(`category rare: ${categoryCounts["rare"] ?? 0} fortunes (expected ${EXPECTED_RARES})`);
  }

  const rareCount = fortunes.filter((f) => f.rarity === "rare").length;
  return {
    ok: errors.length === 0,
    errors,
    total: fortunes.length,
    standardCount: fortunes.length - rareCount,
    rareCount,
    categoryCounts
  };
}
