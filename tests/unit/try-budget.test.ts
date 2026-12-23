import { describe, expect, it } from "vitest";
import { encodeTryBudget, parseTryBudget } from "@/lib/try-budget";

describe("parseTryBudget", () => {
  it("reads a saved budget and style", () => {
    expect(parseTryBudget(encodeTryBudget({ budget: "40 lakhs", style: "tamil-hindu" }))).toEqual({ budget: "40 lakhs", style: "tamil-hindu" });
  });
  it("ignores missing, broken or odd values", () => {
    expect(parseTryBudget(null)).toBeNull();
    expect(parseTryBudget("{not json")).toBeNull();
    expect(parseTryBudget(JSON.stringify({ budget: "lots", style: "muslim" }))).toBeNull();
    expect(parseTryBudget(JSON.stringify({ budget: "40L", style: "space-wedding" }))).toBeNull();
  });
});
