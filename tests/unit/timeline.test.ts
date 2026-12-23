import { describe, expect, it } from "vitest";
import type { PlainPayment } from "@/lib/budget";
import { calendarCells, groupPaid, groupTimeline, parseMonth, paymentTiles, shortAmount } from "@/lib/timeline";

const now = new Date("2026-12-23T06:00:00Z"); // 23 Dec in Colombo
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
let n = 0;
const pay = (over: Partial<PlainPayment>): PlainPayment => ({
  id: String(++n),
  categoryId: "c",
  label: "x",
  amountCents: 100_00,
  status: "planned",
  payerKey: "bride",
  ...over,
});

const list = [
  pay({ dueDate: day(2026, 12, 20), amountCents: 20_000_00 }), // late 3 days
  pay({ dueDate: day(2026, 12, 29), amountCents: 150_000_00 }),
  pay({ dueDate: day(2027, 1, 5), amountCents: 100_000_00 }),
  pay({ dueDate: day(2027, 3, 1), amountCents: 600_000_00 }),
  pay({ status: "paid", paidAt: day(2026, 11, 2), amountCents: 50_000_00 }),
  pay({ status: "paid", paidAt: day(2026, 12, 1), amountCents: 70_000_00 }),
];

describe("groupTimeline", () => {
  it("puts late ones first and groups the rest by month", () => {
    const t = groupTimeline(list, now);
    expect(t.late).toHaveLength(1);
    expect(t.months.map((m) => [m.title, m.items.length])).toEqual([
      ["December 2026", 1],
      ["January 2027", 1],
      ["March 2027", 1],
    ]);
  });
  it("groups paid ones newest first", () => {
    expect(groupPaid(list).map((m) => m.title)).toEqual(["December 2026", "November 2026"]);
  });
});

describe("paymentTiles", () => {
  it("adds up late, next 30 days, still to pay and paid", () => {
    const t = paymentTiles(list, 2, now);
    expect(t.late).toEqual({ cents: 20_000_00, count: 1, oldestDays: 3 });
    expect(t.next30).toEqual({ cents: 250_000_00, count: 2 });
    expect(t.stillToPay).toEqual({ cents: 870_000_00, count: 4 });
    expect(t.paid).toEqual({ cents: 120_000_00, count: 2 });
    expect(t.missingProof).toBe(2);
  });
});

describe("calendar", () => {
  it("starts weeks on Monday", () => {
    const cells = calendarCells(2027, 0); // 1 Jan 2027 is a Friday
    expect(cells.slice(0, 5)).toEqual([null, null, null, null, 1]);
    expect(cells.length % 7).toBe(0);
    expect(cells.filter(Boolean)).toHaveLength(31);
  });
  it("reads ?month= safely", () => {
    expect(parseMonth("2027-01", now)).toEqual({ year: 2027, month: 0 });
    expect(parseMonth("2027-13", now)).toEqual({ year: 2026, month: 11 });
    expect(parseMonth(undefined, now)).toEqual({ year: 2026, month: 11 });
  });
  it("shortens amounts for tags", () => {
    expect(shortAmount(100_000_00)).toBe("Rs. 1L");
    expect(shortAmount(150_000_00)).toBe("Rs. 1.5L");
    expect(shortAmount(50_000_00)).toBe("Rs. 50k");
    expect(shortAmount(500_00)).toBe("Rs. 500");
  });
});
