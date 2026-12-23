import { describe, expect, it } from "vitest";
import { addDays, localDate } from "@/lib/dates";
import { plan, subjectFor, type CategoryLite, type MemberLite, type PaymentLite, type PlanInput, type WeddingLite } from "@/lib/reminders/plan";

// Wednesday 23 Dec 2026 in Colombo.
const today = new Date(Date.UTC(2026, 11, 23));
const d = (n: number) => addDays(today, n);

const wedding: WeddingLite = { id: "w1", names: "Nimali & Kasun", weddingDate: d(142), totalBudgetCents: 5_000_000_00, reminderOffsets: [7, 1] };
const prefs = { payments: true, digest: true, budgetAlerts: true, milestones: true, missingProof: true };
const owner: MemberLite = { userId: "u1", weddingId: "w1", role: "owner", email: "nimali@example.test", firstName: "Nimali", prefs, unsubscribedAll: false };
const viewer: MemberLite = { ...owner, userId: "u3", role: "viewer", email: "amma@example.test", firstName: "Amma" };
const venue: CategoryLite = { id: "c1", weddingId: "w1", key: "venue", name: "Venue & food", plannedCents: 2_000_000_00 };

let n = 0;
function pay(o: Partial<PaymentLite>): PaymentLite {
  n += 1;
  return { id: `p${n}`, weddingId: "w1", categoryId: "c1", title: "Shiran Photography", label: "Balance", amountCents: 150_000_00, status: "planned", attachmentCount: 0, ...o };
}
function run(o: Partial<PlanInput>) {
  return plan({ today, weddings: [wedding], payments: [], categories: [venue], members: [owner], sentItems: new Set(), ...o });
}

describe("payment nudges", () => {
  it("reminds 7 days and 1 day before, on the day, and on the overdue chain", () => {
    const due = (days: number) => run({ payments: [pay({ dueDate: d(days) })] });
    for (const days of [7, 1, 0, -1, -3, -10, -17, -31]) expect(due(days), `days ${days}`).toHaveLength(1);
    for (const days of [6, 2, -2, -4, -11, -38]) expect(due(days), `days ${days}`).toHaveLength(0);
  });

  it("writes subjects that lead with the amount and who it's for", () => {
    expect(run({ payments: [pay({ dueDate: d(7) })] })[0].subject).toBe("Rs. 150,000 to Shiran Photography is due in 7 days");
    expect(run({ payments: [pay({ dueDate: d(1) })] })[0].subject).toBe("Rs. 150,000 to Shiran Photography is due tomorrow");
    expect(run({ payments: [pay({ dueDate: d(0) })] })[0].subject).toBe("Today: Rs. 150,000 to Shiran Photography is due");
    expect(run({ payments: [pay({ dueDate: d(-3) })] })[0].subject).toBe("Did you pay Shiran Photography? Rs. 150,000 was due 20 Dec 2026");
  });

  it("marks due-today and late emails urgent", () => {
    expect(run({ payments: [pay({ dueDate: d(7) })] })[0].urgent).toBe(false);
    expect(run({ payments: [pay({ dueDate: d(0) })] })[0].urgent).toBe(true);
    expect(run({ payments: [pay({ dueDate: d(-1) })] })[0].urgent).toBe(true);
  });

  it("follows the wedding's own reminder days", () => {
    const w = { ...wedding, reminderOffsets: [3] };
    expect(run({ weddings: [w], payments: [pay({ dueDate: d(3) })] })).toHaveLength(1);
    expect(run({ weddings: [w], payments: [pay({ dueDate: d(7) })] })).toHaveLength(0);
  });

  it("stays quiet for snoozed payments, until the snooze ends", () => {
    expect(run({ payments: [pay({ dueDate: d(1), snoozedUntil: d(3) })] })).toHaveLength(0);
    expect(run({ payments: [pay({ dueDate: d(0), snoozedUntil: d(0) })] })).toHaveLength(1);
  });

  it("stays quiet when reminders are off for the payment, or it's paid", () => {
    expect(run({ payments: [pay({ dueDate: d(1), remindersOff: true })] })).toHaveLength(0);
    expect(run({ payments: [pay({ dueDate: d(1), status: "paid", paidAt: d(0), attachmentCount: 1 })] })).toHaveLength(0);
  });

  it("merges everything for one person into one email, soonest first", () => {
    const emails = run({ payments: [pay({ dueDate: d(7), amountCents: 60_000_00 }), pay({ dueDate: d(-1), title: "Rose Décor" })] });
    expect(emails).toHaveLength(1);
    expect(emails[0].items.map((i) => i.kind === "payment" && i.days)).toEqual([-1, 7]);
    expect(emails[0].subject).toBe("2 payments need you now · Rs. 210,000");
    expect(emails[0].key).toBe("daily/w1/u1/2026-12-23");
  });
});

describe("who gets what", () => {
  it("never sends payment nudges to viewers", () => {
    expect(run({ members: [owner, viewer], payments: [pay({ dueDate: d(1) })] }).map((e) => e.userId)).toEqual(["u1"]);
  });

  it("respects each person's switches and 'unsubscribe from all'", () => {
    const p = [pay({ dueDate: d(1) })];
    expect(run({ members: [{ ...owner, prefs: { ...prefs, payments: false } }], payments: p })).toHaveLength(0);
    expect(run({ members: [{ ...owner, unsubscribedAll: true }], payments: p })).toHaveLength(0);
  });

  it("doesn't repeat items already emailed (a second run the same day sends nothing new)", () => {
    const p = [pay({ dueDate: d(1) })];
    const first = run({ payments: p });
    const sent = new Set(first[0].items.map((i) => `u1|${i.key}`));
    expect(run({ payments: p, sentItems: sent })).toHaveLength(0);
  });
});

describe("budget, proof and milestones", () => {
  it("alerts once a month when a category is booked over plan, but not the safety cushion", () => {
    const p = [pay({ status: "paid", paidAt: d(-40), amountCents: 2_100_000_00, attachmentCount: 1 })];
    const [email] = run({ payments: p });
    expect(email.subject).toBe("Venue & food is Rs. 100,000 over plan");
    expect(email.items[0].key).toBe("over/c1/2026-12");
    const cushion = { ...venue, key: "buffer", name: "Safety cushion" };
    expect(run({ categories: [cushion], payments: p })).toHaveLength(0);
  });

  it("asks for a receipt 3 to 30 days after paying, once", () => {
    const at = (ago: number) => run({ payments: [pay({ status: "paid", paidAt: d(-ago), dueDate: undefined })] });
    expect(at(2)).toHaveLength(0);
    expect(at(3)[0].subject).toBe("Add the receipt for Shiran Photography");
    expect(at(30)).toHaveLength(1);
    expect(at(31)).toHaveLength(0);
  });

  it("celebrates 100 days to go with the share already paid, for viewers too", () => {
    const w = { ...wedding, weddingDate: d(100) };
    const p = [pay({ status: "paid", paidAt: d(-60), amountCents: 2_900_000_00, attachmentCount: 1, categoryId: "c9" })];
    const emails = run({ weddings: [w], members: [owner, viewer], payments: p, categories: [] });
    expect(emails.map((e) => e.subject)).toEqual(["100 days to go! You've paid 58% of your budget", "100 days to go! You've paid 58% of your budget"]);
  });
});

describe("Sunday week ahead", () => {
  const sunday = new Date(Date.UTC(2026, 11, 27));
  it("sends the week ahead on Sunday even with nothing urgent, if the person wants it", () => {
    const p = [pay({ dueDate: addDays(sunday, 3), amountCents: 210_000_00 }), pay({ status: "paid", paidAt: addDays(sunday, -2), attachmentCount: 0 })];
    const [email] = run({ today: sunday, payments: p });
    expect(email.week).toMatchObject({ dueCount: 1, dueCents: 210_000_00, paidThisWeekCents: 150_000_00, missingProof: 1, daysToGo: 138 });
    expect(email.subject).toBe("Your week ahead: 1 payment, Rs. 210,000");
    expect(run({ today: sunday, payments: p, members: [{ ...owner, prefs: { ...prefs, digest: false } }] })).toHaveLength(0);
  });

  it("isn't sent on other days", () => {
    expect(run({ payments: [pay({ dueDate: d(3) })] })).toHaveLength(0);
  });
});

describe("time zone", () => {
  it("02:00 UTC (when the job runs) is 07:30 the same day in Colombo", () => {
    expect(localDate(new Date("2026-12-23T02:00:00Z"))).toEqual(today);
    // 20:00 UTC is already the next day in Colombo (01:30).
    expect(localDate(new Date("2026-12-22T20:00:00Z"))).toEqual(today);
  });
});

describe("subjectFor", () => {
  it("has a fallback for a quiet week", () => {
    expect(subjectFor([], { dueCount: 0, dueCents: 0, lateCount: 0, paidThisWeekCents: 0, missingProof: 0, daysToGo: 10 })).toBe("Your week ahead: nothing due");
  });
});
