import { describe, expect, it } from "vitest";
import {
  budgetTotals,
  categorySummaries,
  milestones,
  payerTotals,
  replan,
  retotal,
  shareFor,
  splitEqually,
  upNext,
  type PlainCategory,
  type PlainPayment,
} from "@/lib/budget";
import { dueState, parseLocalDate, relativeDue } from "@/lib/dates";

const rs = (n: number) => n * 100;
const day = (s: string) => parseLocalDate(s)!;
const NOW = new Date("2026-12-23T04:00:00Z"); // 09:30 in Colombo

const payers = [
  { key: "bride", label: "Bride's family" },
  { key: "groom", label: "Groom's family" },
  { key: "couple", label: "The couple" },
];

const cats: PlainCategory[] = [
  { id: "venue", key: "venue", name: "Venue & food", icon: "plate", plannedCents: rs(2_000_000) },
  { id: "decor", key: "decor", name: "Décor & Poruwa", icon: "flower", plannedCents: rs(350_000) },
  { id: "rings", key: "jewellery", name: "Jewellery & rings", icon: "ring", plannedCents: rs(300_000) },
  { id: "cake", key: "cake", name: "Cake & kavili", icon: "cake", plannedCents: rs(100_000) },
  { id: "buffer", key: "buffer", name: "Buffer", icon: "shield", plannedCents: rs(250_000) },
];

let n = 0;
const pay = (x: Partial<PlainPayment> & Pick<PlainPayment, "categoryId" | "amountCents" | "status">): PlainPayment => ({
  id: `p${++n}`,
  label: "Payment",
  payerKey: "couple",
  ...x,
});

const payments: PlainPayment[] = [
  pay({ categoryId: "venue", amountCents: rs(500_000), status: "paid", paidAt: day("2026-10-02"), payerKey: "bride" }),
  pay({ categoryId: "venue", amountCents: rs(750_000), status: "planned", dueDate: day("2027-03-15"), payerKey: "bride" }),
  pay({ categoryId: "decor", amountCents: rs(100_000), status: "paid", paidAt: day("2026-11-18"), payerKey: "bride" }),
  pay({ categoryId: "decor", amountCents: rs(330_000), status: "planned", dueDate: day("2026-12-20"), payerKey: "groom" }),
  pay({ categoryId: "rings", amountCents: rs(300_000), status: "paid", paidAt: day("2026-08-15"), payerKey: "bride" }),
  pay({ categoryId: "cake", amountCents: rs(90_000), status: "planned", dueDate: day("2026-12-28"), payerKey: "shared" }),
];

describe("categorySummaries", () => {
  const s = Object.fromEntries(categorySummaries(cats, payments).map((c) => [c.id, c]));
  it("adds paid and booked amounts per category", () => {
    expect(s.venue.paidCents).toBe(rs(500_000));
    expect(s.venue.bookedCents).toBe(rs(1_250_000));
    expect(s.venue.chip).toBe("25% paid");
  });
  it("flags categories booked over plan", () => {
    expect(s.decor.state).toBe("over");
    expect(s.decor.overCents).toBe(rs(80_000));
    expect(s.decor.chip).toBe("Booked Rs. 80,000 over plan");
  });
  it("knows fully paid, nothing paid and the cushion", () => {
    expect(s.rings.chip).toBe("Fully paid");
    expect(s.cake.chip).toBe("Nothing paid yet");
    expect(s.buffer.chip).toBe("Ready if you need it");
    expect(s.rings.pctPaid).toBe(100);
  });
  it("filters to one family's share", () => {
    const groom = Object.fromEntries(
      categorySummaries(cats, payments, { payerKey: "groom", payers }).map((c) => [c.id, c]),
    );
    expect(groom.venue.bookedCents).toBe(0);
    expect(groom.decor.bookedCents).toBe(rs(330_000));
    expect(groom.cake.bookedCents).toBe(rs(30_000)); // a third of a shared Rs. 90,000
  });
});

describe("splitEqually / shareFor", () => {
  it("adds up exactly, last payer takes the leftover", () => {
    expect(splitEqually(100, ["a", "b", "c"])).toEqual([
      { payerKey: "a", cents: 33 },
      { payerKey: "b", cents: 33 },
      { payerKey: "c", cents: 34 },
    ]);
  });
  it("uses a stored split when there is one", () => {
    const p = pay({ categoryId: "cake", amountCents: 1000, status: "paid", payerKey: "shared", split: [{ payerKey: "bride", cents: 700 }, { payerKey: "groom", cents: 300 }] });
    expect(shareFor(p, "bride", payers)).toBe(700);
    expect(shareFor(p, "couple", payers)).toBe(0);
  });
});

describe("budgetTotals / payerTotals", () => {
  it("works out paid, still to pay and left", () => {
    expect(budgetTotals(rs(5_000_000), payments)).toEqual({
      totalBudgetCents: rs(5_000_000),
      paidCents: rs(900_000),
      stillToPayCents: rs(1_170_000),
      leftCents: rs(4_100_000),
      pctPaid: 18,
    });
  });
  it("shares are based on what's been paid", () => {
    const { basis, rows } = payerTotals(payments, payers);
    expect(basis).toBe("paid");
    expect(rows.map((r) => [r.key, r.sharePct])).toEqual([["bride", 100], ["groom", 0], ["couple", 0]]);
    expect(rows[1].plannedCents).toBe(rs(330_000) + rs(30_000));
  });
  it("falls back to booked amounts before anything is paid", () => {
    const planned = payments.filter((p) => p.status === "planned");
    expect(payerTotals(planned, payers).basis).toBe("booked");
  });
});

describe("upNext / dueState", () => {
  it("lists planned payments by due date with their state", () => {
    const list = upNext(payments, NOW);
    expect(list.map((p) => [p.categoryId, p.state])).toEqual([["decor", "late"], ["cake", "soon"], ["venue", "later"]]);
  });
  it("knows today and tomorrow in Colombo time", () => {
    expect(dueState({ status: "planned", dueDate: day("2026-12-23") }, NOW)).toBe("today");
    expect(relativeDue(day("2026-12-24"), NOW)).toBe("tomorrow");
    expect(relativeDue(day("2026-12-20"), NOW)).toBe("3 days late");
  });
  it("rejects impossible dates", () => {
    expect(parseLocalDate("2027-02-31")).toBeNull();
    expect(parseLocalDate("14/05/2027")).toBeNull();
  });
});

describe("replan", () => {
  const total = rs(3_000_000);
  it("takes a raise from the cushion and keeps the total", () => {
    const r = replan(cats, total, "decor", rs(430_000), true);
    expect(r.changes).toEqual([{ id: "decor", plannedCents: rs(430_000) }, { id: "buffer", plannedCents: rs(170_000) }]);
    expect(r.totalBudgetCents).toBe(total);
  });
  it("grows the total when the cushion runs dry", () => {
    const r = replan(cats, total, "venue", rs(2_400_000), true);
    expect(r.fromCushionCents).toBe(rs(250_000));
    expect(r.totalBudgetCents).toBe(total + rs(150_000));
  });
  it("gives savings back to the cushion", () => {
    const r = replan(cats, total, "cake", rs(60_000), true);
    expect(r.changes[1]).toEqual({ id: "buffer", plannedCents: rs(290_000) });
    expect(r.totalBudgetCents).toBe(total);
  });
  it("moves the total when not using the cushion", () => {
    expect(replan(cats, total, "cake", rs(150_000), false).totalBudgetCents).toBe(total + rs(50_000));
  });
});

describe("milestones", () => {
  it("lists what's done and the next countdown", () => {
    const m = milestones({ weddingDate: day("2027-05-14"), poruwaTime: "10:42", summaries: categorySummaries(cats, payments), now: NOW });
    expect(m.done).toEqual(["Nekath fixed", "Venue booked", "Jewellery & rings fully paid"]);
    expect(m.next).toBe("Next: 100 days to go");
  });
});

describe("retotal", () => {
  it("puts a bigger total into the cushion", () => {
    expect(retotal(cats, rs(3_000_000), rs(3_100_000))).toEqual({ cushionId: "buffer", cushionCents: rs(350_000), totalBudgetCents: rs(3_100_000) });
  });
  it("takes a smaller total out of the cushion, but not below zero", () => {
    expect(retotal(cats, rs(3_000_000), rs(2_800_000))?.cushionCents).toBe(rs(50_000));
    expect(retotal(cats, rs(3_000_000), rs(2_700_000))).toBeNull();
  });
});
