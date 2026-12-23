"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { destroyWeddingFiles, uploadsReady } from "@/lib/cloudinary";
import { connectDb } from "@/lib/db";
import { Activity, Attachment, Category, EmailLog, Invite, Member, Payment, Vendor, Wedding, WeddingEvent } from "@/lib/models";
import { requireMember } from "@/lib/permissions";
import { fieldErrors } from "@/lib/validation/auth";
import { PAYER_COLORS, isDeleteConfirmed, payersSchema, weddingDetailsSchema } from "@/lib/validation/settings";
import type { ActionResult } from "./result";

type Fields = Partial<Record<string, string>>;

/** Names, guest estimate and reminder days. Owner only. The date lives on the wedding-day event. */
export async function updateWeddingDetails(weddingId: string, input: unknown): Promise<ActionResult<{ message: string }, Fields>> {
  await requireMember(weddingId, "owner");
  const parsed = weddingDetailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  await connectDb();
  await Wedding.updateOne(
    { _id: weddingId },
    { $set: { coupleNames: { partnerA: v.partnerA, partnerB: v.partnerB }, guestEstimate: v.guests, reminderOffsets: v.reminderDays } },
  );
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { message: "Saved." } };
}

/** Rename, add or remove who pays. A payer with payments can't be removed. Owner only. */
export async function updatePayers(weddingId: string, input: unknown): Promise<ActionResult<{ message: string }>> {
  await requireMember(weddingId, "owner");
  const parsed = payersSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the payers." };
  await connectDb();
  const wedding = await Wedding.findById(weddingId).select("payers").lean();
  if (!wedding) return { ok: false, error: "We couldn't find this wedding." };

  const known = new Map(wedding.payers.map((p) => [p.key, p]));
  const keep = new Set(parsed.data.map((p) => p.key).filter((k): k is string => Boolean(k && known.has(k))));
  const removed = wedding.payers.filter((p) => !keep.has(p.key));
  for (const p of removed) {
    const used = await Payment.exists({ weddingId, deletedAt: null, $or: [{ payerKey: p.key }, { "split.payerKey": p.key }] });
    if (used) return { ok: false, error: `${p.label} has payments, so they can't be removed. Rename them instead.` };
  }

  const taken = new Set(keep);
  const next = parsed.data.map((p, i) => {
    const old = p.key ? known.get(p.key) : undefined;
    if (old && keep.has(old.key)) return { key: old.key, label: p.label, color: old.color ?? PAYER_COLORS[i % PAYER_COLORS.length] };
    let key = "";
    do key = `p-${Math.random().toString(36).slice(2, 8)}`;
    while (taken.has(key));
    taken.add(key);
    const used = new Set([...known.values()].map((x) => x.color));
    return { key, label: p.label, color: PAYER_COLORS.find((c) => !used.has(c)) ?? PAYER_COLORS[i % PAYER_COLORS.length] };
  });
  await Wedding.updateOne({ _id: weddingId }, { $set: { payers: next } });
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { message: "Payers saved." } };
}

/**
 * Delete the wedding and everything in it, receipts included. Owner only, after typing "delete".
 * Receipt files go first: if Cloudinary can't remove them, nothing else is deleted either.
 */
export async function deleteWedding(weddingId: string, typed: string): Promise<ActionResult> {
  const { user } = await requireMember(weddingId, "owner");
  if (!isDeleteConfirmed(typed)) return { ok: false, error: "Type delete to confirm." };
  await connectDb();
  const hasFiles = await Attachment.exists({ weddingId });
  if (hasFiles) {
    if (!uploadsReady()) return { ok: false, error: "Receipts can't be removed right now. Nothing was deleted." };
    try {
      await destroyWeddingFiles(weddingId);
    } catch (err) {
      console.error("deleteWedding: cloudinary failed", { weddingId, error: err instanceof Error ? err.message : String(err) });
      return { ok: false, error: "We couldn't remove the receipts just now. Nothing was deleted. Please try again." };
    }
  }
  await Promise.all([
    Attachment.deleteMany({ weddingId }),
    Payment.deleteMany({ weddingId }),
    Vendor.deleteMany({ weddingId }),
    Category.deleteMany({ weddingId }),
    WeddingEvent.deleteMany({ weddingId }),
    Activity.deleteMany({ weddingId }),
    Invite.deleteMany({ weddingId }),
    EmailLog.deleteMany({ weddingId }),
    Member.deleteMany({ weddingId }),
  ]);
  await Wedding.deleteOne({ _id: weddingId });
  console.info("wedding deleted", { weddingId, by: user.id });
  redirect("/home");
}
