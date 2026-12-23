import { describe, expect, it } from "vitest";
import {
  demoCategories,
  demoOverPlan,
  demoPayerSplit,
  demoReducer,
  demoTotals,
  demoUpNext,
  demoVendors,
  initialDemo,
  missingProof,
} from "@/lib/demo-wedding";

describe("demo wedding", () => {
  it("starts with photography over plan and the hotel's 2nd payment up next", () => {
    const s = initialDemo();
    expect(demoOverPlan(s)).toMatchObject({ key: "photo", overCents: 11_500_000 }); // Rs. 115,000
    expect(demoUpNext(s)[0]).toMatchObject({ id: "p2", day: 7 });
    expect(demoTotals(s)).toEqual({ paidCents: 101_250_000, leftCents: 298_750_000, pctPaid: 25 });
  });

  it("marking a payment paid moves the totals and the up-next list", () => {
    const s = demoReducer(initialDemo(), { type: "markPaid", id: "p2" });
    expect(demoTotals(s).paidCents).toBe(161_250_000);
    expect(demoUpNext(s)[0].id).toBe("p6");
    expect(s.activity[0].text).toBe("You paid Rs. 600,000 to Lotus Grand Hotel");
    expect(demoReducer(s, { type: "markPaid", id: "p2" })).toBe(s); // already paid: no change
  });

  it("adds an expense in cents and ignores bad amounts", () => {
    const s0 = initialDemo();
    const s = demoReducer(s0, { type: "add", amountCents: 5_000_000, categoryKey: "music", title: "Music & drummers", payer: "groom", event: "wedding", paid: true });
    expect(s.payments).toHaveLength(s0.payments.length + 1);
    expect(demoCategories(s).find((c) => c.key === "music")?.bookedCents).toBe(10_000_000);
    expect(demoReducer(s0, { type: "add", amountCents: 0, categoryKey: "music", title: "x", payer: "groom", event: "wedding", paid: true })).toBe(s0);
  });

  it("moving from the cushion clears the over-plan and keeps the total", () => {
    const s0 = initialDemo();
    const s = demoReducer(s0, { type: "moveFromCushion", categoryKey: "photo" });
    expect(demoOverPlan(s)).toBeNull();
    const sum = (x: typeof s) => demoCategories(x).reduce((t, c) => t + c.plannedCents, 0);
    expect(sum(s)).toBe(sum(s0));
    expect(sum(s)).toBe(s.totalCents);
  });

  it("a new total re-plans from scratch; half-typed amounts keep the last good one", () => {
    let s = demoReducer(initialDemo(), { type: "moveFromCushion", categoryKey: "photo" });
    s = demoReducer(s, { type: "budget", raw: "1 crore" });
    expect(s.totalCents).toBe(1_000_000_000);
    expect(s.moved).toEqual({});
    s = demoReducer(s, { type: "budget", raw: "1 cr" });
    s = demoReducer(s, { type: "budget", raw: "lots" });
    expect(s.budgetRaw).toBe("lots");
    expect(s.totalCents).toBeGreaterThan(0);
  });

  it("proof links to the newest paid payment without one", () => {
    const s0 = initialDemo();
    expect(missingProof(s0).map((p) => p.id)).toEqual(["p5", "p10", "p11"]);
    const s = demoReducer(s0, { type: "proof", kind: "bank" });
    expect(s.files[0]).toMatchObject({ kind: "bank", paymentId: "p5" });
    expect(missingProof(s)).toHaveLength(2);
  });

  it("payer split adds up to 100", () => {
    const split = demoPayerSplit(initialDemo());
    expect(split.reduce((t, r) => t + r.pct, 0)).toBe(100);
  });

  it("groups vendors with their schedule", () => {
    const hotel = demoVendors(initialDemo()).find((v) => v.name === "Lotus Grand Hotel");
    expect(hotel).toMatchObject({ contractCents: 150_000_000, paidCents: 30_000_000 });
    expect(hotel?.schedule.map((p) => p.label)).toEqual(["Advance", "2nd payment", "Balance"]);
  });

  it("invites need a name", () => {
    const s0 = initialDemo();
    expect(demoReducer(s0, { type: "invite", name: "  ", role: "view" })).toBe(s0);
    expect(demoReducer(s0, { type: "invite", name: "Thaththa", role: "view" }).people.at(-1)).toMatchObject({ name: "Thaththa", pending: true });
  });
});
