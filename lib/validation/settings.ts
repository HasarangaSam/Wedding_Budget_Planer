import { z } from "zod";

/** Settings forms: wedding details, payers, delete. Pure, shared by the forms and the actions. */

export const REMINDER_DAY_OPTIONS = [14, 7, 3, 1] as const;
export const MAX_PAYERS = 6;
export const PAYER_COLORS = ["kandyan-red", "antique-gold", "charcoal", "betel-green"] as const;

const name = (label: string) => z.string().trim().min(1, `Please add ${label}.`).max(40, "Names can be up to 40 letters.");

export const weddingDetailsSchema = z.object({
  partnerA: name("a name"),
  partnerB: name("a name"),
  guests: z.coerce.number().int().min(0, "Guests can't be negative.").max(5000, "Up to 5,000 guests."),
  reminderDays: z
    .array(z.coerce.number().pipe(z.union(REMINDER_DAY_OPTIONS.map((d) => z.literal(d)) as [z.ZodLiteral<14>, z.ZodLiteral<7>, z.ZodLiteral<3>, z.ZodLiteral<1>])))
    .min(1, "Pick at least one reminder day.")
    .transform((days) => [...new Set(days)].sort((a, b) => b - a)),
});
export type WeddingDetailsInput = z.input<typeof weddingDetailsSchema>;

export const payersSchema = z
  .array(
    z.object({
      key: z.string().regex(/^[a-z0-9-]{1,24}$/).optional(),
      label: z.string().trim().min(1, "Give each payer a name.").max(40, "Up to 40 letters."),
    }),
  )
  .min(1, "Keep at least one payer.")
  .max(MAX_PAYERS, `Up to ${MAX_PAYERS} payers.`)
  .refine((list) => new Set(list.map((p) => p.label.toLowerCase())).size === list.length, "Two payers have the same name.");
export type PayersInput = z.input<typeof payersSchema>;

/** Deleting needs the owner to type this word. */
export const DELETE_WORD = "delete";
export const isDeleteConfirmed = (typed: string) => typed.trim().toLowerCase() === DELETE_WORD;
