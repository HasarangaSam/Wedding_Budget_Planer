"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { logActivity, paymentLabel } from "@/lib/activity";
import { destroyFile, signUpload, uploadsReady, verifyUpload } from "@/lib/cloudinary";
import { ALLOWED_FORMATS, ALLOWED_TYPES, FILE_KINDS, KIND_LABEL, MAX_BYTES, MAX_PER_PAYMENT, checkUpload, ownsPublicId } from "@/lib/files";
import { Attachment, Payment, Vendor } from "@/lib/models";
import { requireMember } from "@/lib/permissions";
import { recount } from "@/lib/attachments";
import type { ActionResult } from "./result";

const objectId = z.string().regex(/^[a-f0-9]{24}$/);

/** Step 1: the server picks where the file goes and signs it. */
export async function startUpload(
  weddingId: string,
  file: { contentType: string; size: number },
): Promise<ActionResult<{ uploadUrl: string; fields: Record<string, string> }>> {
  await requireMember(weddingId, "editor");
  const problem = checkUpload({ contentType: String(file?.contentType ?? ""), size: Number(file?.size ?? 0) });
  if (problem) return { ok: false, error: problem };
  if (!uploadsReady()) return { ok: false, error: "Uploads aren't set up yet (Cloudinary keys are missing)." };
  const s = signUpload(weddingId);
  const fields: Record<string, string> = { api_key: s.apiKey, signature: s.signature };
  for (const [k, v] of Object.entries(s.params)) fields[k] = String(v);
  return { ok: true, data: { uploadUrl: s.uploadUrl, fields } };
}

const FinishInput = z.object({
  upload: z.object({
    public_id: z.string().max(200),
    version: z.number().int().positive(),
    signature: z.string().max(100),
    format: z.string().max(10),
    bytes: z.number().int().positive(),
    type: z.string(),
    width: z.number().int().optional(),
    height: z.number().int().optional(),
    pages: z.number().int().optional(),
  }),
  kind: z.enum(FILE_KINDS),
  originalName: z.string().max(200).optional(),
  paymentId: objectId.optional(),
  vendorId: objectId.optional(),
});

/** Step 2: check Cloudinary really stored it in this wedding's folder, then save the details. */
export async function finishUpload(
  weddingId: string,
  input: unknown,
): Promise<ActionResult<{ id: string; kind: string; name: string }>> {
  const { user } = await requireMember(weddingId, "editor");
  const parsed = FinishInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That upload didn't finish. Please try again." };
  const { upload: u, kind, paymentId, vendorId } = parsed.data;
  const format = u.format.toLowerCase();
  if (
    !ownsPublicId(weddingId, u.public_id) ||
    u.type !== "authenticated" ||
    !verifyUpload(u.public_id, u.version, u.signature) ||
    !ALLOWED_FORMATS.includes(format) ||
    u.bytes > MAX_BYTES
  ) {
    return { ok: false, error: "That upload couldn't be checked. Please try again." };
  }
  await connectDb();
  let payment: { label: string; vendorId?: unknown; categoryId?: unknown } | null = null;
  if (paymentId) {
    payment = await Payment.findOne({ _id: paymentId, weddingId, deletedAt: null }).select("label vendorId categoryId").lean();
    if (!payment) return { ok: false, error: "We couldn't find that payment." };
    const count = await Attachment.countDocuments({ paymentId, deletedAt: null });
    if (count >= MAX_PER_PAYMENT) return { ok: false, error: `Up to ${MAX_PER_PAYMENT} files per payment.` };
  }
  if (vendorId && !(await Vendor.exists({ _id: vendorId, weddingId }))) return { ok: false, error: "We couldn't find that vendor." };

  const contentType = Object.entries(ALLOWED_TYPES).find(([, f]) => f === (format === "jpeg" ? "jpg" : format))?.[0] ?? "image/jpeg";
  const name = (parsed.data.originalName || `${KIND_LABEL[kind].toLowerCase()}.${format}`).slice(0, 200);
  const doc = await Attachment.create({
    weddingId,
    paymentId: paymentId ?? null,
    vendorId,
    kind,
    cloudinary: { publicId: u.public_id, resourceType: "image", type: "authenticated", format, version: u.version, pages: u.pages },
    contentType,
    sizeBytes: u.bytes,
    width: u.width,
    height: u.height,
    originalName: name,
    uploadedBy: user.id,
  });
  if (paymentId) await recount(paymentId);
  const label = payment ? await paymentLabel(payment) : name;
  await logActivity(weddingId, user.id, "attachment.added", { type: "attachment", id: doc._id.toString(), label });
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { id: doc._id.toString(), kind, name } };
}

/** Receipts page: say which payment a file belongs to (or none). */
export async function attachToPayment(weddingId: string, fileId: string, paymentId: string | null): Promise<ActionResult> {
  await requireMember(weddingId, "editor");
  if (!isValidObjectId(fileId) || (paymentId && !isValidObjectId(paymentId))) return { ok: false, error: "Something's not right. Please try again." };
  await connectDb();
  const file = await Attachment.findOne({ _id: fileId, weddingId, deletedAt: null }).lean();
  if (!file) return { ok: false, error: "We couldn't find that file." };
  if (paymentId) {
    if (!(await Payment.exists({ _id: paymentId, weddingId, deletedAt: null }))) return { ok: false, error: "We couldn't find that payment." };
    if ((await Attachment.countDocuments({ paymentId, deletedAt: null })) >= MAX_PER_PAYMENT) {
      return { ok: false, error: `Up to ${MAX_PER_PAYMENT} files per payment.` };
    }
  }
  await Attachment.updateOne({ _id: fileId }, { $set: { paymentId } });
  if (file.paymentId) await recount(file.paymentId.toString());
  if (paymentId) await recount(paymentId);
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}

export async function setFileKind(weddingId: string, fileId: string, kind: string): Promise<ActionResult> {
  await requireMember(weddingId, "editor");
  if (!isValidObjectId(fileId) || !FILE_KINDS.includes(kind as (typeof FILE_KINDS)[number])) return { ok: false, error: "Something's not right." };
  await connectDb();
  await Attachment.updateOne({ _id: fileId, weddingId, deletedAt: null }, { $set: { kind } });
  revalidatePath(`/w/${weddingId}/receipts`);
  return { ok: true, data: undefined };
}

/** Remove a file: deletes it from Cloudinary and from the list. */
export async function removeFile(weddingId: string, fileId: string): Promise<ActionResult> {
  const { user } = await requireMember(weddingId, "editor");
  if (!isValidObjectId(fileId)) return { ok: false, error: "We couldn't find that file." };
  await connectDb();
  const file = await Attachment.findOne({ _id: fileId, weddingId, deletedAt: null }).lean();
  if (!file) return { ok: false, error: "We couldn't find that file." };
  try {
    if (file.cloudinary?.publicId) await destroyFile(file.cloudinary.publicId);
  } catch (err) {
    console.error("cloudinary destroy failed", err instanceof Error ? err.message : err);
    return { ok: false, error: "We couldn't remove it just now. Please try again." };
  }
  await Attachment.deleteOne({ _id: fileId });
  if (file.paymentId) await recount(file.paymentId.toString());
  await logActivity(weddingId, user.id, "attachment.removed", { type: "attachment", id: fileId, label: file.originalName ?? "file" });
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}
