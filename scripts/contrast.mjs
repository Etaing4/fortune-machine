// WCAG 2.1 contrast audit for the machine's palette. Run with node.
// Fails (exit 1) if any listed text/background pair drops below its target.

function lum(hex) {
  const c = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(fg, bg) {
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

// [label, fg, bg, required]
const pairs = [
  ["ticket ink on aged paper", "#2a241c", "#e8ddc4", 4.5],
  ["ticket meta on aged paper", "#6b5f4b", "#e8ddc4", 4.5],
  ["rare ink on rare paper", "#4a2a6b", "#e4d9ea", 4.5],
  ["body text on background", "#d9cfbb", "#121110", 4.5],
  ["dim text on background", "#9a8f7c", "#121110", 4.5],
  ["gears-hot amber on background", "#d99a2b", "#121110", 4.5],
  ["context teal on background", "#7fb3a8", "#121110", 4.5],
  ["brass lever label on background", "#b08d3f", "#121110", 4.5],
  ["button text on charcoal", "#e8ddc4", "#221f1c", 4.5],
  ["quiet button text on charcoal", "#9a8f7c", "#221f1c", 4.5],
  ["danger button text on charcoal", "#d98a72", "#221f1c", 4.5],
  ["slot category teal on slot bg", "#7fb3a8", "#201d1a", 4.5],
  ["slot text on slot bg", "#d9cfbb", "#201d1a", 4.5],
  ["undiscovered placeholder on slot bg", "#93836c", "#1a1815", 4.5],
  ["rare seal on rare slot bg", "#caa64f", "#262030", 4.5],
  ["slot date on slot bg", "#9a8f7c", "#201d1a", 4.5],
  ["focus outline on background", "#e8b04a", "#121110", 3.0]
];

let failed = 0;
console.log("CONTRAST AUDIT (WCAG 2.1)");
for (const [label, fg, bg, min] of pairs) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"}  ${r.toFixed(2)}:1 (min ${min}:1)  ${label}  ${fg} on ${bg}`
  );
}
console.log(failed === 0 ? "ALL PAIRS PASS" : `${failed} PAIR(S) BELOW TARGET`);
process.exit(failed === 0 ? 0 : 1);
