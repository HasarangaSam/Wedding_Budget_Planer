import "server-only";
import { Activity, Category, Vendor } from "@/lib/models";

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

/** "Shiran Photography · 2nd payment": how a payment is named in the feed. */
export async function paymentLabel(p: { vendorId?: unknown; categoryId?: unknown; label: string }) {
  const [vendor, category] = await Promise.all([
    p.vendorId ? Vendor.findById(p.vendorId).select("name").lean() : null,
    p.categoryId ? Category.findById(p.categoryId).select("name").lean() : null,
  ]);
  return `${vendor?.name ?? category?.name ?? "Payment"} · ${p.label}`;
}
