"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { connectDb } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { SHARED, splitEqually } from "@/lib/budget";
import { parseLocalDate } from "@/lib/dates";
import { Category, Payment, Vendor, Wedding } from "@/lib/models";
import { requireMember } from "@/lib/permissions";
import { fieldErrors } from "@/lib/validation/auth";
import { vendorSchema } from "@/lib/validation/vendor";
import type { ActionResult } from "./result";

/** Add a vendor and (optionally) its payment schedule in one go. */
export async function addVendor(
  weddingId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }, Partial<Record<string, string>>>> {
  const { user } = await requireMember(weddingId, "editor");
  const parsed = vendorSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  await connectDb();
  const [wedding, category] = await Promise.all([
    Wedding.findById(weddingId).select("payers").lean(),
    Category.findOne({ _id: v.categoryId, weddingId }).select("_id").lean(),
  ]);
  if (!wedding || !category) return { ok: false, error: "Pick a category.", fields: { categoryId: "Pick a category." } };
  const payerKeys = wedding.payers.map((p) => p.key);
  if (v.payerKey !== SHARED && !payerKeys.includes(v.payerKey)) return { ok: false, error: "Pick who's paying." };

  const vendor = await Vendor.create({
    weddingId,
    categoryId: v.categoryId,
    name: v.name,
    packageName: v.packageName || undefined,
    contractCents: v.contractCents || undefined,
    status: v.status,
    contact: v.phone || v.email ? { phone: v.phone || undefined, whatsapp: v.phone || undefined, email: v.email || undefined } : undefined,
    notes: v.notes || undefined,
  });
  const vendorId = vendor._id.toString();

  try {
    if (v.schedule.length) {
      await Payment.insertMany(
        v.schedule.map((r) => {
          const date = parseLocalDate(r.date)!;
          return {
            weddingId,
            categoryId: v.categoryId,
            vendorId,
            label: r.label,
            amountCents: r.amountCents,
            status: r.paid ? "paid" : "planned",
            ...(r.paid ? { paidAt: date, paidMarkedBy: user.id } : { dueDate: date }),
            payerKey: v.payerKey,
            split: v.payerKey === SHARED ? splitEqually(r.amountCents, payerKeys) : undefined,
            createdBy: user.id,
          };
        }),
      );
    }
  } catch (err) {
    // No transactions on a standalone server: undo by hand.
    await Promise.all([Vendor.deleteOne({ _id: vendorId }), Payment.deleteMany({ vendorId })]);
    console.error("addVendor failed", err instanceof Error ? err.message : err);
    return { ok: false, error: "We couldn't save that. Please try again." };
  }

  await logActivity(weddingId, user.id, "vendor.created", { type: "vendor", id: vendorId, label: v.name }, v.contractCents || undefined);
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { id: vendorId } };
}
