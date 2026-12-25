import { GLYPHS, PHRASES } from "./stitch-font";

/**
 * Cross-stitch geometry. Everything stitched on the site uses the grid of the printed cup sleeve:
 * one cell = one cross, and arms run slightly past the cell so neighbours overlap like the print.
 * Positions are in half-stitches, because the sleeve and the letters both use half steps.
 */
export type Stitches = { points: number[]; width: number; height: number };

const n = (v: number) => String(Math.round(v * 100) / 100);

/** One SVG path for many crosses. Units: one stitch = 1. */
export function stitchPath(points: number[]): string {
  let d = "";
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i] / 2 - 0.04;
    const y = points[i + 1] / 2 - 0.04;
    d += `M${n(x)} ${n(y)}l1.08 1.08m0-1.08l-1.08 1.08`;
  }
  return d;
}

function bounds(points: number[]): Stitches {
  let w = 0;
  let h = 0;
  for (let i = 0; i < points.length; i += 2) {
    w = Math.max(w, points[i] / 2 + 1);
    h = Math.max(h, points[i + 1] / 2 + 1);
  }
  return { points, width: w, height: h };
}

/** Text to stitches: a stored Arabic phrase, or Latin capitals and digits. Null if it can't be sewn. */
export function stitchText(text: string): Stitches | null {
  const phrase = PHRASES[text];
  if (phrase) return bounds(phrase);
  const out: number[] = [];
  let cursor = 0;
  for (const ch of text.toUpperCase()) {
    if (ch === " ") {
      cursor += 6;
      continue;
    }
    const g = GLYPHS[ch];
    if (!g) return null;
    let right = 0;
    for (let i = 0; i < g.length; i += 2) {
      out.push(g[i] + cursor, g[i + 1]);
      right = Math.max(right, g[i]);
    }
    cursor += right + 4;
  }
  if (!out.length) return null;
  return bounds(out);
}

export function stitchBitmap(rows: string[]): Stitches {
  const points: number[] = [];
  rows.forEach((row, y) => [...row].forEach((c, x) => c !== "." && points.push(x * 2, y * 2)));
  return { points, width: Math.max(...rows.map((r) => r.length)), height: rows.length };
}

/** Motifs read cell by cell from the printed sleeve. */
export const DEER = stitchBitmap([
  "..x...........",
  "x.x..x..x.....",
  ".xxx..xx......",
  "....x.x.......",
  ".....x........",
  "....xxx.......",
  "...x.xx.......",
  "..xxxxx.......",
  ".....xxxxxxxx.",
  "...xxxxxxxxxxx",
  "...x.xxxxxxxx.",
  "...x.x....x.x.",
  ".....x....x.x.",
]);
export const SNOWFLAKE = stitchBitmap([
  "...x.....x...",
  "...xx...xx...",
  "...xxx.xxx...",
  "xxx.xx.xx.xxx",
  ".xxx.x.x.xxx.",
  "..xxx...xxx..",
  "......x......",
  "..xxx...xxx..",
  ".xxx.x.x.xxx.",
  "xxx.xx.xx.xxx",
  "...xxx.xxx...",
  "...xx...xx...",
  "...x.....x...",
]);
