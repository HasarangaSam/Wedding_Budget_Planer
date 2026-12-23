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
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}
