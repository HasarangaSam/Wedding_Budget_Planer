import type { PlainPayment } from "@/lib/budget";

/** Paid and still-to-pay totals per event, from the payments tagged to it. */
export function eventTotals(payments: Pick<PlainPayment, "eventId" | "status" | "amountCents">[]) {
  const totals = new Map<string, { paidCents: number; plannedCents: number; count: number }>();
  for (const p of payments) {
    if (!p.eventId) continue;
    const t = totals.get(p.eventId) ?? { paidCents: 0, plannedCents: 0, count: 0 };
    if (p.status === "paid") t.paidCents += p.amountCents;
    else t.plannedCents += p.amountCents;
    t.count += 1;
    totals.set(p.eventId, t);
  }
  return totals;
}

/** "18:30" → "6:30 pm" for event cards. */
export function to12h(time: string | null | undefined): string | null {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}
