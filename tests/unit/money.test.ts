import { describe, expect, it } from "vitest";
import { amountWarning, formatLKR, parseAmount, percent, toLakhs } from "@/lib/money";

describe("parseAmount", () => {
  it.each([
    ["50000", 5_000_000],
    ["12.5L", 125_000_000],
    ["12.5 lakh", 125_000_000],
    ["12.5 lakhs", 125_000_000],
    ["1.2M", 120_000_000],
    ["1.2 mn", 120_000_000],
    ["50k", 5_000_000],
    ["50K", 5_000_000],
    ["Rs. 1,50,000", 15_000_000],
    ["rs 150,000", 15_000_000],
    ["1 crore", 1_000_000_000],
    ["2cr", 2_000_000_000],
    ["1500.50", 150_050],
    ["  75L ", 750_000_000],
    [".5L", 5_000_000],
    ["0.25 lakhs", 2_500_000],
  ])("%s → %i cents", (input, cents) => {
    expect(parseAmount(input)).toBe(cents);
  });

  it.each(["", "abc", "0", "0L", "-500", "12..5", "5 bananas", "1.234", "99999999999", "1e5"])(
    "rejects %s",
    (input) => {
      expect(parseAmount(input)).toBeNull();
    },
  );

  it("has no float errors", () => {
    expect(parseAmount("0.1L")).toBe(1_000_000); // Rs. 10,000 exactly
    expect(parseAmount("19.99")).toBe(1_999);
  });
});

describe("formatLKR", () => {
  it("uses international grouping and hides empty cents", () => {
    expect(formatLKR(125_000_000)).toBe("Rs. 1,250,000");
    expect(formatLKR(500_000_000)).toBe("Rs. 5,000,000");
    expect(formatLKR(0)).toBe("Rs. 0");
  });
  it("shows cents when there are some", () => {
    expect(formatLKR(150_050)).toBe("Rs. 1,500.50");
    expect(formatLKR(100, { decimals: true })).toBe("Rs. 1.00");
  });
  it("handles negative amounts", () => {
    expect(formatLKR(-8_000_000)).toBe("-Rs. 80,000");
  });
});

describe("toLakhs", () => {
  it.each([
    [500_000_000, "50 lakhs"],
    [125_000_000, "12.5 lakhs"],
    [10_000_000, "1 lakh"],
    [22_500_000, "2.25 lakhs"],
    [5_000_000, ""],
  ])("%i → %s", (cents, text) => {
    expect(toLakhs(cents)).toBe(text);
  });
});

describe("amountWarning / percent", () => {
  it("warns only above Rs. 50 million", () => {
    expect(amountWarning(500_000_000)).toBeNull();
    expect(amountWarning(12_000_000_000)).toMatch(/Rs. 120,000,000/);
  });
  it("rounds and survives a zero total", () => {
    expect(percent(178, 500)).toBe(36);
    expect(percent(5, 0)).toBe(0);
  });
});
