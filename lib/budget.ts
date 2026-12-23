/**
 * Budget maths for the dashboard, budget page and add-expense flow.
 * Totals are always calculated from payments, never stored. Pure, unit tested.
 */
import { daysUntil, dueState, type DueState } from "@/lib/dates";
import { formatLKR, percent } from "@/lib/money";

export const SHARED = "shared";

export type Payer = { key: string; label: string; color?: string };
export type PlainCategory = { id: string; key: string; name: string; icon: string; plannedCents: number };
export type PlainPayment = {
  id: string;
  categoryId: string;
  vendorId?: string;
  vendorName?: string;
  eventId?: string;
  label: string;
  amountCents: number;
  status: "planned" | "paid";
  dueDate?: Date;
  paidAt?: Date;
  payerKey: string;
  split?: { payerKey: string; cents: number }[];
  attachmentCount?: number;
  snoozedUntil?: Date;
  note?: string;
};

/** Split an amount equally; the last payer takes the leftover cents so it adds up exactly. */
export function splitEqually(amountCents: number, payerKeys: string[]) {
  if (payerKeys.length === 0) return [];
  const each = Math.floor(amountCents / payerKeys.length);
  return payerKeys.map((payerKey, i) => ({
    payerKey,
    cents: i === payerKeys.length - 1 ? amountCents - each * (payerKeys.length - 1) : each,
  }));
}

/** How much of a payment belongs to one payer (shared payments use their split, else equal shares). */
export function shareFor(p: PlainPayment, payerKey: string, payers: Payer[]): number {
  if (p.split?.length) return p.split.find((s) => s.payerKey === payerKey)?.cents ?? 0;
  if (p.payerKey === SHARED) {
    return splitEqually(p.amountCents, payers.map((x) => x.key)).find((s) => s.payerKey === payerKey)?.cents ?? 0;
  }
  return p.payerKey === payerKey ? p.amountCents : 0;
}

export type CategoryState = "over" | "full" | "none" | "partial" | "cushion";

export type CategorySummary = PlainCategory & {
  paidCents: number;
  bookedCents: number; // paid + still to pay
  overCents: number; // booked above the plan
  pctPaid: number; // 0–100, for the bar
  state: CategoryState;
  chip: string;
};

/** One card per category: paid / planned, the bar and the chip ("36% paid", "Fully paid", "Booked Rs. 80,000 over plan"). */
export function categorySummaries(
  categories: PlainCategory[],
  payments: PlainPayment[],
  filter?: { payerKey: string; payers: Payer[] },
): CategorySummary[] {
  const amount = (p: PlainPayment) => (filter ? shareFor(p, filter.payerKey, filter.payers) : p.amountCents);
  return categories.map((c) => {
    const mine = payments.filter((p) => p.categoryId === c.id);
    const paidCents = mine.filter((p) => p.status === "paid").reduce((s, p) => s + amount(p), 0);
    const bookedCents = mine.reduce((s, p) => s + amount(p), 0);
    const overCents = filter ? 0 : Math.max(0, bookedCents - c.plannedCents);
    const pctPaid = c.plannedCents > 0 ? Math.min(100, percent(paidCents, c.plannedCents)) : paidCents > 0 ? 100 : 0;
    let state: CategoryState;
    let chip: string;
    if (overCents > 0) {
      state = "over";
      chip = `Booked ${formatLKR(overCents)} over plan`;
    } else if (paidCents > 0 && paidCents >= c.plannedCents) {
      state = "full";
      chip = "Fully paid";
    } else if (paidCents === 0 && c.key === "buffer") {
      state = "cushion";
      chip = "Ready if you need it";
    } else if (paidCents === 0) {
      state = "none";
      chip = "Nothing paid yet";
    } else {
      state = "partial";
      chip = `${percent(paidCents, c.plannedCents)}% paid`;
    }
    return { ...c, paidCents, bookedCents, overCents, pctPaid, state, chip };
  });
}

/** The ring: paid vs the total budget, and what's left. */
export function budgetTotals(totalBudgetCents: number, payments: PlainPayment[]) {
  const paidCents = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amountCents, 0);
  const stillToPayCents = payments.filter((p) => p.status === "planned").reduce((s, p) => s + p.amountCents, 0);
  return {
    totalBudgetCents,
    paidCents,
    stillToPayCents,
    leftCents: totalBudgetCents - paidCents, // negative = over budget
    pctPaid: percent(paidCents, totalBudgetCents),
  };
}

/** Who's paying: each payer's paid and planned amounts and share of what's been paid (or booked, before anything is paid). */
export function payerTotals(payments: PlainPayment[], payers: Payer[]) {
  const rows = payers.map((payer) => {
    let paidCents = 0;
    let plannedCents = 0;
    for (const p of payments) {
      const share = shareFor(p, payer.key, payers);
      if (p.status === "paid") paidCents += share;
      else plannedCents += share;
    }
    return { ...payer, paidCents, plannedCents };
  });
  const totalPaid = rows.reduce((s, r) => s + r.paidCents, 0);
  const basis = totalPaid > 0 ? "paid" : "booked";
  const value = (r: (typeof rows)[number]) => (basis === "paid" ? r.paidCents : r.paidCents + r.plannedCents);
  const total = rows.reduce((s, r) => s + value(r), 0);
  return { basis, rows: rows.map((r) => ({ ...r, sharePct: percent(value(r), total) })) };
}

/** The next payments to make, late ones first. */
export function upNext(payments: PlainPayment[], now: Date = new Date(), limit = 3) {
  return payments
    .filter((p) => p.status === "planned" && p.dueDate)
    .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime())
    .slice(0, limit)
    .map((p) => ({ ...p, state: dueState(p, now) as DueState }));
}

/**
 * Change one category's plan. With `fromCushion`, the difference comes out of (or goes back to)
 * the safety cushion so the total stays the same; if the cushion runs dry the total grows by the rest.
 * Without it, the total budget moves by the difference.
 */
export function replan(
  categories: PlainCategory[],
  totalBudgetCents: number,
  categoryId: string,
  newPlannedCents: number,
  fromCushion: boolean,
) {
  const target = categories.find((c) => c.id === categoryId);
  if (!target) throw new Error("Unknown category");
  if (!Number.isInteger(newPlannedCents) || newPlannedCents < 0) throw new Error("Plan must be whole cents");
  const diff = newPlannedCents - target.plannedCents;
  const changes: { id: string; plannedCents: number }[] = [{ id: target.id, plannedCents: newPlannedCents }];
  const cushion = categories.find((c) => c.key === "buffer" && c.id !== categoryId);
  let fromCushionCents = 0;
  if (fromCushion && cushion && diff !== 0) {
    fromCushionCents = diff > 0 ? Math.min(diff, cushion.plannedCents) : diff; // negative = money back
    changes.push({ id: cushion.id, plannedCents: cushion.plannedCents - fromCushionCents });
  }
  return { changes, totalBudgetCents: totalBudgetCents + diff - fromCushionCents, fromCushionCents };
}

/** Milestone chips on the dashboard. */
export function milestones(input: {
  weddingDate: Date;
  poruwaTime?: string | null;
  summaries: CategorySummary[];
  now?: Date;
}) {
  const done: string[] = [];
  if (input.poruwaTime) done.push("Nekath fixed");
  const venue = input.summaries.find((c) => c.key === "venue");
  if (venue && venue.paidCents > 0) done.push("Venue booked");
  for (const c of input.summaries) {
    if (c.state === "full" && c.key !== "buffer") done.push(`${c.name} fully paid`);
  }
  const days = daysUntil(input.weddingDate, input.now);
  const next = [180, 100, 50, 30, 7, 1].find((m) => m < days);
  return { done: done.slice(0, 5), next: days > 0 && next ? `Next: ${next} ${next === 1 ? "day" : "days"} to go` : null };
}

/**
 * Change the total budget. The difference goes into (or comes out of) the safety cushion,
 * so the categories still add up to the total. Returns null when the cushion can't cover a cut.
 */
export function retotal(categories: PlainCategory[], totalBudgetCents: number, newTotalCents: number) {
  if (!Number.isInteger(newTotalCents) || newTotalCents <= 0) throw new Error("Total must be whole cents");
  const cushion = categories.find((c) => c.key === "buffer");
  const diff = newTotalCents - totalBudgetCents;
  if (!cushion) return null;
  const cushionCents = cushion.plannedCents + diff;
  if (cushionCents < 0) return null;
  return { cushionId: cushion.id, cushionCents, totalBudgetCents: newTotalCents };
}
