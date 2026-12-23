import { describe, expect, it } from "vitest";
import { buildSchedule, scheduleProblem } from "@/lib/schedule";
import { toIntlDigits, whatsappLink } from "@/lib/phone";

const rs = (n: number) => n * 100;
const today = new Date(Date.UTC(2026, 11, 23));
const weddingDate = new Date(Date.UTC(2027, 4, 14));

describe("buildSchedule", () => {
  it("always adds up to the contract", () => {
    for (const preset of ["full", "advance-balance", "advance-1", "advance-2"] as const) {
      for (const contract of [rs(500_000), rs(123_457), rs(99)]) {
        const rows = buildSchedule({ contractCents: contract, preset, today, weddingDate });
        expect(rows.reduce((s, r) => s + r.amountCents, 0)).toBe(contract);
      }
    }
  });

  it("makes a 30% advance, equal instalments and a balance a week before the wedding", () => {
    const rows = buildSchedule({ contractCents: rs(500_000), preset: "advance-2", today, weddingDate });
    expect(rows.map((r) => [r.label, r.amountCents / 100])).toEqual([
      ["Advance", 150_000],
      ["2nd payment", 116_000],
      ["3rd payment", 116_000],
      ["Final balance", 118_000],
    ]);
    expect(rows[0].date).toEqual(today);
    expect(rows.at(-1)!.date.toISOString().slice(0, 10)).toBe("2027-05-07");
    expect(rows[1].date < rows[2].date && rows[2].date < rows.at(-1)!.date).toBe(true);
  });

  it("uses a given advance, and never schedules the balance in the past", () => {
    const rows = buildSchedule({ contractCents: rs(100_000), preset: "advance-balance", today, weddingDate: today, advanceCents: rs(40_000) });
    expect(rows.map((r) => r.amountCents / 100)).toEqual([40_000, 60_000]);
    expect(rows[1].date).toEqual(today);
  });

  it("returns nothing for a zero contract", () => {
    expect(buildSchedule({ contractCents: 0, preset: "advance-1", today, weddingDate })).toEqual([]);
  });
});

describe("scheduleProblem", () => {
  it("checks the total and missing amounts", () => {
    expect(scheduleProblem([{ amountCents: rs(100) }, { amountCents: rs(50) }], rs(150))).toBeNull();
    expect(scheduleProblem([{ amountCents: rs(100) }], rs(150))).toMatch(/less than the contract \(by Rs\. 50\)/);
    expect(scheduleProblem([{ amountCents: rs(200) }], rs(150))).toMatch(/more/);
    expect(scheduleProblem([{ amountCents: null }], rs(150))).toBe("Every payment needs an amount.");
  });
});

describe("phone links", () => {
  it("turns Sri Lankan numbers into international digits", () => {
    expect(toIntlDigits("077 123 4567")).toBe("94771234567");
    expect(toIntlDigits("+94 77 123-4567")).toBe("94771234567");
    expect(toIntlDigits("0094771234567")).toBe("94771234567");
    expect(toIntlDigits("771234567")).toBe("94771234567");
    expect(toIntlDigits("call me")).toBeNull();
    expect(whatsappLink("0771234567")).toBe("https://wa.me/94771234567");
  });
});
