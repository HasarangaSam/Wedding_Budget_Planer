import "server-only";
import { Activity } from "@/lib/models";

type Verb = "payment.created" | "payment.paid" | "vendor.created" | "attachment.added" | "attachment.removed" | "payment.snoozed";

/** Write one line to the wedding's activity feed. Never fails the action that called it. */
export async function logActivity(
  weddingId: string,
  actorUserId: string,
  verb: Verb,
  subject: { type: "payment" | "vendor" | "attachment"; id: string; label: string },
  amountCents?: number,
) {
  try {
    await Activity.create({ weddingId, actorUserId, verb, subject, amountCents });
  } catch (err) {
    console.error("activity log failed", verb, err instanceof Error ? err.message : err);
  }
}
