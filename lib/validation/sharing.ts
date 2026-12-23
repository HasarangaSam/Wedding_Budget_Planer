import { z } from "zod";

export const INVITE_ROLES = [
  { value: "editor", label: "Can edit", help: "Adds expenses, marks payments paid, uploads receipts" },
  { value: "viewer", label: "Can view", help: "Sees the budget, payments and receipts. Gets the Sunday week ahead" },
] as const;

export const SIDES = [
  { value: "bride", label: "Bride's family" },
  { value: "groom", label: "Groom's family" },
  { value: "couple", label: "The couple" },
  { value: "planner", label: "Planner" },
] as const;

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Type a real email address.").max(254, "That email is too long."),
  role: z.enum(["editor", "viewer"], { message: "Pick what they can do." }),
  side: z.enum(["bride", "groom", "couple", "planner"]).optional(),
});
export type InviteInput = z.input<typeof inviteSchema>;

export const REMINDER_KEYS = ["payments", "digest", "budgetAlerts", "milestones", "missingProof"] as const;
export type ReminderKey = (typeof REMINDER_KEYS)[number];

export const remindersSchema = z.object({
  allOff: z.boolean(),
  payments: z.boolean(),
  digest: z.boolean(),
  budgetAlerts: z.boolean(),
  milestones: z.boolean(),
  missingProof: z.boolean(),
});
export type RemindersInput = z.input<typeof remindersSchema>;
