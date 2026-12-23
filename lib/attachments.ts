import "server-only";
import { isValidObjectId } from "mongoose";
import { MAX_PER_PAYMENT } from "@/lib/files";
import { Attachment, Payment } from "@/lib/models";

// Not a "use server" file on purpose: these helpers must never be callable from the browser.

/** Keep payment.attachmentCount in step (used by the "missing proof" lists). */
export async function recount(paymentId: string) {
  const n = await Attachment.countDocuments({ paymentId, deletedAt: null });
  await Payment.updateOne({ _id: paymentId }, { $set: { attachmentCount: n } });
}

/** Link files uploaded in Add expense to the new payment. Only this user's unlinked uploads in this wedding. */
export async function linkUploads(weddingId: string, userId: string, paymentId: string, ids: string[]) {
  const clean = ids.filter((id) => isValidObjectId(id)).slice(0, MAX_PER_PAYMENT);
  if (!clean.length) return;
  await Attachment.updateMany(
    { _id: { $in: clean }, weddingId, paymentId: null, uploadedBy: userId, deletedAt: null },
    { $set: { paymentId } },
  );
  await recount(paymentId);
}
