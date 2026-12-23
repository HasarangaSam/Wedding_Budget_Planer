import { z } from "zod";
import { addDays, localDate, parseLocalDate } from "@/lib/dates";
import { MAX_RUPEES } from "@/lib/money";

/** The three choices on the Add expense screen. "Advance paid" is a paid payment labelled "Advance". */
export const ADD_STATUSES = ["paid", "advance", "due"] as const;
export type AddStatus = (typeof ADD_STATUSES)[number];

export const STATUS_OPTIONS: { value: AddStatus; label: string }[] = [
  { value: "paid", label: "Paid" },
  { value: "advance", label: "Advance paid" },
  { value: "due", label: "Due later" },
];

export const DEFAULT_LABEL: Record<AddStatus, string> = { paid: "Payment", advance: "Advance", due: "Balance" };

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");

export const addPaymentSchema = z
  .object({
    categoryId: z.string().regex(/^[a-f0-9]{24}$/, "Pick a category."),
    amountCents: z
      .number({ message: "Type the amount." })
      .int()
      .min(100, "Type the amount.")
      .max(MAX_RUPEES * 100, "That amount is too big."),
    status: z.enum(ADD_STATUSES),
    date: dateText,
    label: z.string().trim().max(80, "Up to 80 letters.").optional(),
    payerKey: z.string().min(1, "Pick who's paying.").max(40),
    note: z.string().trim().max(500, "Up to 500 letters.").optional(),
  })
  .superRefine((v, ctx) => {
    const d = parseLocalDate(v.date);
    const today = localDate();
    if (!d) return ctx.addIssue({ code: "custom", path: ["date"], message: "Pick a real date." });
    if (v.status !== "due" && d > today) ctx.addIssue({ code: "custom", path: ["date"], message: "A paid date can't be in the future." });
    if (v.status !== "due" && d < addDays(today, -365 * 5)) ctx.addIssue({ code: "custom", path: ["date"], message: "That date is too far back." });
    if (v.status === "due" && d > addDays(today, 365 * 5)) ctx.addIssue({ code: "custom", path: ["date"], message: "Pick a date within 5 years." });
  });

export type AddPaymentInput = z.input<typeof addPaymentSchema>;

/** Keypad: press a key on the current rupee digits. Keeps at most 10 digits (under Rs. 10bn). */
export function pressKey(digits: string, key: string): string {
  if (key === "back") return digits.slice(0, -1);
  if (key === "clear") return "";
  if (!/^(\d|000)$/.test(key)) return digits;
  const next = (digits + key).replace(/^0+/, "");
  return next.length > 10 ? digits : next;
}
