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
  // on paper: menu, forms, dashboard
  ["ink", "paper", 4.5],
  ["ink", "paper-deep", 4.5],
  ["ink-soft", "paper", 4.5],
  ["ink-soft", "paper-deep", 4.5],
  ["rust", "paper", 4.5],
  ["rust", "paper-deep", 4.5],
  // on olive: brand pages, buttons, dashboard rail
  ["thread", "olive", 4.5],
  ["thread", "olive-deep", 4.5],
  ["thread-soft", "olive", 4.5],
  ["thread-soft", "olive-deep", 4.5],
  ["thread", "rust-deep", 4.5],
  ["ink", "thread", 4.5],
  // ticket strips on the orders board
  ["ink", "deer", 4.5],
  ["paper", "rust", 4.5],
  // large stitched lettering and table numbers only
  ["deer", "olive", 3],
];

describe("WCAG AA contrast", () => {
  for (const [fg, bg, min] of PAIRS) {
    it(`${fg} on ${bg} >= ${min}`, () => {
      expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(min);
    });
  }
  it("documents that deer orange is never small text on olive", () => {
    expect(ratio(token("deer"), token("olive"))).toBeLessThan(4.5);
  });
});
