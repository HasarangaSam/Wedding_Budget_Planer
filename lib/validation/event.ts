import { z } from "zod";
import { addDays, localDate, parseLocalDate } from "@/lib/dates";

export const EVENT_KIND_OPTIONS = [
  { value: "engagement", label: "Engagement" },
  { value: "registration", label: "Registration" },
  { value: "preshoot", label: "Pre-shoot" },
  { value: "mehendi", label: "Mehendi night" },
  { value: "homecoming", label: "Homecoming" },
  { value: "church", label: "Church ceremony" },
  { value: "nikah", label: "Nikah" },
  { value: "other", label: "Something else" },
] as const;
/** "wedding" exists once (made at onboarding) and can't be added again. */
export const ADDABLE_KINDS = ["engagement", "registration", "preshoot", "mehendi", "homecoming", "church", "nikah", "other"] as const;
export const ALL_KINDS = [...ADDABLE_KINDS, "wedding"] as const;
export type EventKind = (typeof ALL_KINDS)[number];

export const eventSchema = z
  .object({
    kind: z.enum(ALL_KINDS),
    title: z.string().trim().min(1, "Give the event a name.").max(60, "Up to 60 letters."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time.")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    venueName: z.string().trim().max(80, "Up to 80 letters.").optional(),
    city: z.string().trim().max(40, "Up to 40 letters.").optional(),
    guests: z.coerce.number().int("Whole guests only.").min(0, "Can't be negative.").max(5000, "Up to 5,000 guests.").optional(),
  })
  .superRefine((v, ctx) => {
    const d = parseLocalDate(v.date);
    if (!d) return ctx.addIssue({ code: "custom", path: ["date"], message: "Pick a real date." });
    const today = localDate();
    if (d < addDays(today, -365 * 3) || d > addDays(today, 365 * 5)) ctx.addIssue({ code: "custom", path: ["date"], message: "Pick a date within the next 5 years." });
  });
export type EventInput = z.input<typeof eventSchema>;
