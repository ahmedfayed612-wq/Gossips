import { describe, expect, it } from "vitest";
import { DEER, SNOWFLAKE, stitchPath, stitchText } from "@/lib/brand/stitch";
import { getDict } from "@/lib/i18n";

describe("stitched lettering", () => {
  it("can sew every pickup code and table label", () => {
    for (const code of ["G-101", "G-234", "G-567", "G-890", "T1", "T10"]) expect(stitchText(code), code).not.toBeNull();
  });

  it("can sew the headline in both languages", () => {
    // Arabic phrases are stored whole: editing the headline text means regenerating stitch-font.ts.
    for (const locale of ["en", "ar"] as const) {
      const { hero } = getDict(locale);
      expect(stitchText(hero.line1), hero.line1).not.toBeNull();
      expect(stitchText(hero.line2), hero.line2).not.toBeNull();
    }
  });

  it("returns null for text it cannot sew, so the page falls back to type", () => {
    expect(stitchText("قهوة")).toBeNull();
    expect(stitchText("")).toBeNull();
  });

  it("keeps the sleeve's motif sizes", () => {
    expect([DEER.width, DEER.height]).toEqual([14, 13]);
    expect([SNOWFLAKE.width, SNOWFLAKE.height]).toEqual([13, 13]);
  });

  it("draws one cross per stitch", () => {
    expect(stitchPath([0, 0, 2, 0]).match(/M/g)).toHaveLength(2);
  });
});
