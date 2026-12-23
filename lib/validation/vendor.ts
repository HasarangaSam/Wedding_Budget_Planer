import { z } from "zod";
import { addDays, localDate, parseLocalDate } from "@/lib/dates";
import { MAX_RUPEES } from "@/lib/money";
import { scheduleProblem } from "@/lib/schedule";

export const VENDOR_STATUSES = ["booked", "considering", "done"] as const;
export const VENDOR_STATUS_LABEL: Record<(typeof VENDOR_STATUSES)[number], string> = {
  booked: "Booked",
  considering: "Considering",
  done: "All done",
};

const cents = z.number().int().min(0).max(MAX_RUPEES * 100);

export const scheduleRowSchema = z.object({
  label: z.string().trim().min(1, "Name this payment.").max(80),
  amountCents: cents.min(100, "Add the amount."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  paid: z.boolean(),
});

export const vendorSchema = z
  .object({
    name: z.string().trim().min(1, "Add the vendor's name.").max(80, "Up to 80 letters."),
    categoryId: z.string().regex(/^[a-f0-9]{24}$/, "Pick a category."),
    packageName: z.string().trim().max(80).optional(),
    contractCents: cents,
    status: z.enum(VENDOR_STATUSES),
    payerKey: z.string().min(1).max(40),
    phone: z.string().trim().max(30).optional(),
    email: z.union([z.literal(""), z.email("Check the email address.")]).optional(),
    notes: z.string().trim().max(1000).optional(),
    schedule: z.array(scheduleRowSchema).max(8, "Up to 8 payments."),
  })
  .superRefine((v, ctx) => {
    const problem = scheduleProblem(v.schedule, v.contractCents);
    if (problem) ctx.addIssue({ code: "custom", path: ["schedule"], message: problem });
    const today = localDate();
    v.schedule.forEach((r, i) => {
      const d = parseLocalDate(r.date);
      if (!d) return ctx.addIssue({ code: "custom", path: ["schedule", i, "date"], message: "Pick a real date." });
      if (r.paid && d > today) ctx.addIssue({ code: "custom", path: ["schedule", i, "date"], message: "A paid date can't be in the future." });
      if (d > addDays(today, 365 * 5)) ctx.addIssue({ code: "custom", path: ["schedule", i, "date"], message: "Pick a date within 5 years." });
    });
  });

export type VendorInput = z.input<typeof vendorSchema>;
