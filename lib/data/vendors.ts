import "server-only";
import { cache } from "react";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Attachment, Vendor } from "@/lib/models";
import { percent } from "@/lib/money";
import { getBudgetData } from "./budget";

export type VendorStatus = "booked" | "considering" | "done";

/** All vendors with what's paid, booked and next due. Call after requireMember(). */
export const getVendors = cache(async (weddingId: string) => {
  await connectDb();
  const [data, vendors] = await Promise.all([
    getBudgetData(weddingId),
    Vendor.find({ weddingId, deletedAt: null }).sort({ createdAt: 1 }).lean(),
  ]);
  if (!data) return null;
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  return {
    data,
    vendors: vendors.map((v) => {
      const id = v._id.toString();
      const mine = data.payments.filter((p) => p.vendorId === id);
      const paidCents = mine.filter((p) => p.status === "paid").reduce((s, p) => s + p.amountCents, 0);
      const bookedCents = mine.reduce((s, p) => s + p.amountCents, 0);
      const contractCents = v.contractCents ?? 0;
      const next = mine
        .filter((p) => p.status === "planned" && p.dueDate)
        .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime())[0];
      return {
        id,
        name: v.name,
        categoryId: v.categoryId.toString(),
        categoryName: categoryName.get(v.categoryId.toString()) ?? "",
        packageName: v.packageName ?? null,
        status: v.status as VendorStatus,
        contractCents,
        paidCents,
        bookedCents,
        pctPaid: percent(paidCents, contractCents || bookedCents),
        next: next ? { label: next.label, amountCents: next.amountCents, dueDate: next.dueDate! } : null,
        phone: v.contact?.phone ?? v.contact?.whatsapp ?? null,
        email: v.contact?.email ?? null,
        notes: v.notes ?? null,
        payments: mine,
      };
    }),
  };
});

export type VendorSummary = NonNullable<Awaited<ReturnType<typeof getVendors>>>["vendors"][number];

/** One vendor plus how many proof files each of its payments has. */
export async function getVendor(weddingId: string, vendorId: string) {
  if (!isValidObjectId(vendorId)) return null;
  const all = await getVendors(weddingId);
  const vendor = all?.vendors.find((v) => v.id === vendorId);
  if (!all || !vendor) return null;
  const files = await Attachment.find({
    weddingId,
    deletedAt: null,
    $or: [{ vendorId }, { paymentId: { $in: vendor.payments.map((p) => p.id) } }],
  })
    .select("paymentId kind originalName")
    .lean();
  return {
    ...all,
    vendor,
    files: files.map((f) => ({ id: f._id.toString(), paymentId: f.paymentId?.toString() ?? null, kind: f.kind, name: f.originalName ?? "file" })),
  };
}
