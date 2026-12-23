import { describe, expect, it } from "vitest";
import { TEMPLATES, buildCategories, templateTotalPct, type WeddingStyle } from "@/lib/budget-templates";

const styles = Object.keys(TEMPLATES) as WeddingStyle[];

describe("budget templates", () => {
  it.each(styles)("%s percentages add up to 100", (style) => {
    expect(templateTotalPct(style)).toBe(100);
  });

  it.each([0, 1, 99, 500_000_000, 123_456_789, 7])("categories add up exactly to %i cents", (total) => {
    for (const style of styles) {
      const sum = buildCategories(style, total).reduce((s, c) => s + c.plannedCents, 0);
      expect(sum).toBe(total);
    }
  });

  it("matches the design's split for Rs. 5,000,000", () => {
    const cats = buildCategories("sinhala-buddhist", 500_000_000);
    const byKey = Object.fromEntries(cats.map((c) => [c.key, c.plannedCents]));
    expect(byKey.venue).toBe(200_000_000); // Rs. 2,000,000
    expect(byKey.photo).toBe(50_000_000);
    expect(byKey.buffer).toBe(25_000_000);
  });

  it("puts leftover cents in the buffer", () => {
    const cats = buildCategories("sinhala-buddhist", 101);
    const buffer = cats.find((c) => c.key === "buffer")!;
    const others = cats.filter((c) => c.key !== "buffer").reduce((s, c) => s + c.plannedCents, 0);
    expect(buffer.plannedCents).toBe(101 - others);
  });

  it("muslim template has no liquor and adds mehendi", () => {
    const keys = buildCategories("muslim", 100_000).map((c) => c.key);
    expect(keys).not.toContain("liquor");
    expect(keys).toContain("mehendi");
  });

  it("rejects non-integer or negative totals", () => {
    expect(() => buildCategories("christian", 10.5)).toThrow();
    expect(() => buildCategories("christian", -1)).toThrow();
  });
});
