import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/** WCAG AA contrast for every token text/background pair used in the UI. */
const css = readFileSync("app/globals.css", "utf8");
const token = (name: string) => {
  const m = css.match(new RegExp(`--gs-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token ${name} missing`);
  return m[1];
};
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const PAIRS: [text: string, bg: string, min: number][] = [
  ["ink", "paper", 4.5],
  ["ink", "sand", 4.5],
  ["ink", "sage", 4.5],
  ["ink", "blush", 4.5],
  ["ink", "cream", 4.5],
  ["ink-soft", "paper", 4.5],
  ["ink-soft", "sand", 4.5],
  ["paper", "ink", 4.5], // buttons
  ["cream", "ink", 4.5], // footer
  ["sage-deep", "paper", 4.5], // "GO FAST. SIP SLOW." headline
];

describe("WCAG AA contrast", () => {
  for (const [fg, bg, min] of PAIRS) {
    it(`${fg} on ${bg} >= ${min}`, () => {
      expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(min);
    });
  }
  it("documents that sage/blush/taupe are never body text on light backgrounds", () => {
    expect(ratio(token("taupe"), token("paper"))).toBeLessThan(4.5);
    expect(ratio(token("sage"), token("paper"))).toBeLessThan(4.5);
  });
});
