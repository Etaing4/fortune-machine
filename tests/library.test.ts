import { describe, it, expect } from "vitest";
import { FORTUNES, STANDARD_COUNT, RARE_COUNT, TOTAL_COUNT } from "../src/fortunes";
import { validateLibrary } from "../src/validateLibrary";

describe("fortune library", () => {
  const report = validateLibrary(FORTUNES);

  it("passes full validation (counts, ids, categories, lengths, duplicates)", () => {
    // Printed so a validator run doubles as launch evidence.
    console.log("LIBRARY VALIDATION REPORT");
    console.log(`  total fortunes:   ${report.total}`);
    console.log(`  standard:         ${report.standardCount}`);
    console.log(`  rare:             ${report.rareCount}`);
    console.log("  category totals: ", JSON.stringify(report.categoryCounts));
    console.log(`  unique ids:       ${new Set(FORTUNES.map((f) => f.id)).size}`);
    console.log(`  duplicate-text check: ${report.ok ? "PASS" : "FAIL"}`);
    if (!report.ok) console.log("  errors:", report.errors);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
  });

  it("ships exactly 100 standards and 15 rares (115 total)", () => {
    expect(TOTAL_COUNT).toBe(115);
    expect(STANDARD_COUNT).toBe(100);
    expect(RARE_COUNT).toBe(15);
  });

  it("has 20 fortunes in each standard category", () => {
    for (const c of ["ominous", "exciting", "practical", "strange", "defiant"]) {
      expect(report.categoryCounts[c]).toBe(20);
    }
    expect(report.categoryCounts["rare"]).toBe(15);
  });

  it("contains no exclamation marks anywhere", () => {
    expect(FORTUNES.filter((f) => f.text.includes("!"))).toEqual([]);
  });
});
