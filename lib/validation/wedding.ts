import { z } from "zod";
import { parseAmount } from "@/lib/money";
import { parseLocalDate } from "@/lib/dates";

/** Onboarding answers, shared by the wizard (step checks) and createWedding (server). Pure. */

export const STYLE_VALUES = ["sinhala-buddhist", "tamil-hindu", "muslim", "christian", "mixed", "custom"] as const;
export const EXTRA_EVENT_KINDS = ["engagement", "preshoot", "registration", "mehendi", "homecoming"] as const;

export const STYLE_OPTIONS = [
  { value: "sinhala-buddhist", label: "Sinhala Buddhist", hint: "Poruwa, nekath, drummers" },
  { value: "tamil-hindu", label: "Tamil Hindu", hint: "Thali, more for jewellery" },
  { value: "muslim", label: "Muslim", hint: "Nikah, mehendi, no liquor" },
  { value: "christian", label: "Christian", hint: "Church, reception, cake" },
  { value: "mixed", label: "Mixed", hint: "A bit of both families' ways" },
  { value: "custom", label: "Start with the basics", hint: "The usual list, change it later" },
] as const;

export const PAYER_OPTIONS = [
  { key: "bride", label: "Bride's family", color: "kandyan-red" },
  { key: "groom", label: "Groom's family", color: "antique-gold" },
  { key: "couple", label: "The couple", color: "charcoal" },
] as const;

/** Extra events, with a sensible default date relative to the wedding day. */
export const EXTRA_EVENTS = [
  { kind: "engagement", title: "Engagement", offsetDays: -120 },
  { kind: "preshoot", title: "Pre-shoot", offsetDays: -30 },
  { kind: "registration", title: "Registration", offsetDays: -7 },
  { kind: "mehendi", title: "Mehendi night", offsetDays: -1 },
  { kind: "homecoming", title: "Homecoming", offsetDays: 2 },
] as const;

/** Events ticked by default for each style (the couple can change them). */
export const SUGGESTED_EVENTS: Record<(typeof STYLE_OPTIONS)[number]["value"], string[]> = {
  "sinhala-buddhist": ["engagement", "homecoming"],
  "tamil-hindu": ["engagement"],
  muslim: ["mehendi"],
  christian: ["engagement"],
  mixed: ["engagement", "homecoming"],
  custom: [],
};

export const BUDGET_CHIPS = [
  { label: "25L", value: "25L" },
  { label: "35L", value: "35L" },
  { label: "50L", value: "50L" },
  { label: "75L", value: "75L" },
  { label: "1 crore", value: "1 crore" },
] as const;

const name = (label: string) =>
  z.string().trim().min(1, `Please add ${label}.`).max(40, "Names can be up to 40 letters.");

const localDate = (msg: string) =>
  z.string().refine((v) => parseLocalDate(v) !== null, msg);

export const namesStep = z.object({
  yourName: name("your name"),
  partnerName: name("your partner's name"),
  side: z.enum(["bride", "groom", "planner"]).optional(),
});

export const dateStep = z.object({
  weddingDate: localDate("Please pick your wedding date."),
  poruwaTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 10:42.")
    .optional()
    .or(z.literal("")),
});

export const styleStep = z.object({
  style: z.enum(STYLE_VALUES, { message: "Please pick one." }),
  payers: z.array(z.enum(["bride", "groom", "couple"])).min(1, "Pick at least one."),
});

export const eventsStep = z.object({
  events: z
    .array(z.object({ kind: z.enum(EXTRA_EVENT_KINDS), date: localDate("Pick a date for each event.") }))
    .max(EXTRA_EVENTS.length),
});

export const budgetStep = z.object({
  totalBudget: z.string().refine((v) => parseAmount(v) !== null, "Type an amount, like 50L or 5,000,000."),
  guests: z.coerce.number().int().min(0, "Guests can't be negative.").max(5000, "That's a lot of guests! Up to 5,000."),
});

export const onboardingSchema = namesStep.and(dateStep).and(styleStep).and(eventsStep).and(budgetStep);
export type OnboardingInput = z.input<typeof onboardingSchema>;
