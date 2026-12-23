/** Date helpers. All "today" maths happens in the wedding's time zone (Asia/Colombo). Pure, unit tested. */

export const TZ = "Asia/Colombo";
const DAY = 24 * 60 * 60 * 1000;

/** The calendar date in `timeZone` at instant `now`, as UTC midnight (how we store local dates). */
export function localDate(now: Date = new Date(), timeZone = TZ): Date {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
}

/** Whole days from today (in Colombo) until a stored local date. Negative when it has passed. */
export function daysUntil(date: Date, now: Date = new Date(), timeZone = TZ): number {
  return Math.round((date.getTime() - localDate(now, timeZone).getTime()) / DAY);
}

/** "14 May 2027" */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "10 Sep 2026" (fixed month names: some browsers say "Sept"). */
export function formatDate(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "Sep" for a stored date. */
export const monthShort = (date: Date) => MONTHS[date.getUTCMonth()];

export type DueState = "paid" | "late" | "today" | "soon" | "later";

/** Where a payment stands today: late, due today, due within 7 days, or later. */
export function dueState(
  p: { status: "planned" | "paid"; dueDate?: Date | null },
  now: Date = new Date(),
  timeZone = TZ,
): DueState {
  if (p.status === "paid") return "paid";
  if (!p.dueDate) return "later";
  const days = daysUntil(p.dueDate, now, timeZone);
  if (days < 0) return "late";
  if (days === 0) return "today";
  if (days <= 7) return "soon";
  return "later";
}

/** "today", "tomorrow", "in 5 days", "3 days late" */
export function relativeDue(date: Date, now: Date = new Date(), timeZone = TZ): string {
  const d = daysUntil(date, now, timeZone);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "1 day late";
  return d > 0 ? `in ${d} days` : `${-d} days late`;
}

/** A local calendar date ("2027-05-14", from <input type="date">) → UTC midnight, how we store dates. */
export function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return date.getUTCDate() === Number(m[3]) ? date : null; // rejects 31 Feb
}

/** UTC-midnight date → "2027-05-14" for <input type="date">. */
export function toInputDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Add whole days to a stored (UTC midnight) date. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}
