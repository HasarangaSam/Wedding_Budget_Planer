import type { PlainPayment } from "./budget";
import { addDays, daysUntil, localDate } from "./dates";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const monthTitle = (year: number, month: number) => `${MONTH_NAMES[month]} ${year}`;

/** Still-to-pay payments: late ones first, then one group per month, in date order. */
export function groupTimeline(payments: PlainPayment[], now: Date = new Date()) {
  const planned = payments
    .filter((p) => p.status === "planned" && p.dueDate)
    .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime());
  const late = planned.filter((p) => daysUntil(p.dueDate!, now) < 0);
  const months: { key: string; title: string; items: PlainPayment[] }[] = [];
  for (const p of planned) {
    if (daysUntil(p.dueDate!, now) < 0) continue;
    const y = p.dueDate!.getUTCFullYear();
    const m = p.dueDate!.getUTCMonth();
    const key = `${y}-${String(m + 1).padStart(2, "0")}`;
    let group = months.at(-1);
    if (!group || group.key !== key) months.push((group = { key, title: monthTitle(y, m), items: [] }));
    group.items.push(p);
  }
  return { late, months };
}

/** Paid payments, newest first, grouped by month. */
export function groupPaid(payments: PlainPayment[]) {
  const paid = payments.filter((p) => p.status === "paid" && p.paidAt).sort((a, b) => b.paidAt!.getTime() - a.paidAt!.getTime());
  const months: { key: string; title: string; items: PlainPayment[] }[] = [];
  for (const p of paid) {
    const y = p.paidAt!.getUTCFullYear();
    const m = p.paidAt!.getUTCMonth();
    const key = `${y}-${m}`;
    let group = months.at(-1);
    if (!group || group.key !== key) months.push((group = { key, title: monthTitle(y, m), items: [] }));
    group.items.push(p);
  }
  return months;
}

/** The five tiles at the top of the Payments page. */
export function paymentTiles(payments: PlainPayment[], missingProofCount: number, now: Date = new Date()) {
  const planned = payments.filter((p) => p.status === "planned" && p.dueDate);
  const sum = (list: PlainPayment[]) => list.reduce((s, p) => s + p.amountCents, 0);
  const late = planned.filter((p) => daysUntil(p.dueDate!, now) < 0);
  const soon = planned.filter((p) => {
    const d = daysUntil(p.dueDate!, now);
    return d >= 0 && d <= 30;
  });
  const paid = payments.filter((p) => p.status === "paid");
  const oldestLate = late.length ? Math.max(...late.map((p) => -daysUntil(p.dueDate!, now))) : 0;
  return {
    late: { cents: sum(late), count: late.length, oldestDays: oldestLate },
    next30: { cents: sum(soon), count: soon.length },
    stillToPay: { cents: sum(planned), count: planned.length },
    paid: { cents: sum(paid), count: paid.length },
    missingProof: missingProofCount,
  };
}

/** Month grid starting on Monday: nulls pad the first week and the last week. */
export function calendarCells(year: number, month: number): (number | null)[] {
  const first = new Date(Date.UTC(year, month, 1));
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells: (number | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** "2027-01" → {year, month}; anything else → this month in Colombo. */
export function parseMonth(value: string | string[] | undefined, now: Date = new Date()) {
  const m = typeof value === "string" ? /^(\d{4})-(\d{2})$/.exec(value) : null;
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) return { year, month };
  }
  const today = localDate(now);
  return { year: today.getUTCFullYear(), month: today.getUTCMonth() };
}

export const monthKey = (year: number, month: number) => {
  const d = new Date(Date.UTC(year, month, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

/** Short amount for calendar tags: "Rs. 100k", "Rs. 1.5L". */
export function shortAmount(cents: number): string {
  const rupees = Math.round(cents / 100);
  if (rupees >= 100_000) return `Rs. ${trim(rupees / 100_000)}L`;
  if (rupees >= 1_000) return `Rs. ${trim(rupees / 1_000)}k`;
  return `Rs. ${rupees}`;
}
const trim = (n: number) => (Math.round(n * 10) / 10).toString();

/** Snooze lengths offered on a payment. */
export const SNOOZE_DAYS = [1, 3, 7] as const;
export const snoozeUntil = (days: number, now: Date = new Date()) => addDays(localDate(now), days);
