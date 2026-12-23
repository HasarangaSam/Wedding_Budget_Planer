import { addDays } from "./dates";

/** One planned (or already paid) payment in a vendor's schedule. Dates are local midnight (UTC) Dates. */
export type ScheduleRow = { label: string; amountCents: number; date: Date; paid: boolean };

export type SchedulePreset = "full" | "advance-balance" | "advance-1" | "advance-2";

export const SCHEDULE_PRESETS: { value: SchedulePreset; label: string }[] = [
  { value: "full", label: "One payment" },
  { value: "advance-balance", label: "Advance + balance" },
  { value: "advance-1", label: "Advance + 1 instalment + balance" },
  { value: "advance-2", label: "Advance + 2 instalments + balance" },
];

const ADVANCE_PCT = 30;

/**
 * Build a starting schedule for a vendor (docs 04.3 §6.5). The rows always add up to the contract:
 * the advance is 30% (rounded to Rs. 1,000), the rest is split equally and the balance takes the leftover.
 * The advance is due today; the balance a week before the wedding; instalments spread in between.
 */
export function buildSchedule(input: {
  contractCents: number;
  preset: SchedulePreset;
  today: Date;
  weddingDate: Date;
  advanceCents?: number;
}): ScheduleRow[] {
  const { contractCents, preset, today } = input;
  if (!Number.isInteger(contractCents) || contractCents <= 0) return [];
  const balanceDate = maxDate(today, addDays(input.weddingDate, -7));
  if (preset === "full") return [{ label: "Full payment", amountCents: contractCents, date: today, paid: false }];

  const middle = preset === "advance-2" ? 2 : preset === "advance-1" ? 1 : 0;
  const roundTo = 100_000; // Rs. 1,000
  let advance = input.advanceCents ?? Math.round((contractCents * ADVANCE_PCT) / 100 / roundTo) * roundTo;
  advance = Math.min(Math.max(advance, 0), contractCents);
  const rest = contractCents - advance;
  const parts = middle + 1;
  const each = Math.floor(rest / parts / roundTo) * roundTo;

  const span = Math.max(0, Math.round((balanceDate.getTime() - today.getTime()) / 86_400_000));
  const rows: ScheduleRow[] = [{ label: "Advance", amountCents: advance, date: today, paid: false }];
  for (let i = 1; i <= middle; i++) {
    rows.push({
      label: i === 1 ? "2nd payment" : "3rd payment",
      amountCents: each,
      date: addDays(today, Math.round((span * i) / parts)),
      paid: false,
    });
  }
  rows.push({ label: "Final balance", amountCents: contractCents - advance - each * middle, date: balanceDate, paid: false });
  return rows.filter((r) => r.amountCents > 0);
}

/** Friendly problem with a schedule, or null when it's fine. */
export function scheduleProblem(rows: { amountCents: number | null }[], contractCents: number): string | null {
  if (rows.length === 0) return null;
  if (rows.some((r) => !r.amountCents || r.amountCents <= 0)) return "Every payment needs an amount.";
  const total = rows.reduce((s, r) => s + (r.amountCents ?? 0), 0);
  if (contractCents > 0 && total !== contractCents) {
    const diff = Math.abs(total - contractCents) / 100;
    return `The payments add up to ${total > contractCents ? "more" : "less"} than the contract (by Rs. ${diff.toLocaleString("en-LK")}).`;
  }
  return null;
}

function maxDate(a: Date, b: Date) {
  return a > b ? a : b;
}
