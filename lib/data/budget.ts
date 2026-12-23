import "server-only";
import { cache } from "react";
import { connectDb } from "@/lib/db";
import { Category, Payment, Vendor, Wedding, WeddingEvent } from "@/lib/models";
import type { Payer, PlainCategory, PlainPayment } from "@/lib/budget";

/**
 * Everything the budget screens need for one wedding, as plain objects (safe to pass to Client Components).
 * Call only after requireMember(). Every query filters by weddingId.
 */
export const getBudgetData = cache(async (weddingId: string) => {
  await connectDb();
  const [wedding, categories, payments, vendors, events] = await Promise.all([
    Wedding.findById(weddingId).lean(),
    Category.find({ weddingId, hidden: { $ne: true } }).sort({ sortOrder: 1 }).lean(),
    Payment.find({ weddingId, deletedAt: null }).lean(),
    Vendor.find({ weddingId, deletedAt: null }).select("name").lean(),
    WeddingEvent.find({ weddingId }).sort({ date: 1, sortOrder: 1 }).lean(),
  ]);
  if (!wedding) return null;
  const vendorName = new Map(vendors.map((v) => [v._id.toString(), v.name]));

  return {
    wedding: {
      id: wedding._id.toString(),
      partnerA: wedding.coupleNames.partnerA,
      partnerB: wedding.coupleNames.partnerB,
      weddingDate: wedding.weddingDate,
      poruwaTime: wedding.poruwaTime ?? null,
      totalBudgetCents: wedding.totalBudgetCents,
      payers: wedding.payers.map((p) => ({ key: p.key, label: p.label, color: p.color ?? undefined })) as Payer[],
    },
    categories: categories.map(
      (c): PlainCategory => ({ id: c._id.toString(), key: c.key, name: c.name, icon: c.icon, plannedCents: c.plannedCents }),
    ),
    payments: payments.map(
      (p): PlainPayment => ({
        id: p._id.toString(),
        categoryId: p.categoryId.toString(),
        vendorId: p.vendorId?.toString(),
        vendorName: p.vendorId ? vendorName.get(p.vendorId.toString()) : undefined,
        eventId: p.eventId?.toString(),
        label: p.label,
        amountCents: p.amountCents,
        status: p.status as "planned" | "paid",
        dueDate: p.dueDate ?? undefined,
        paidAt: p.paidAt ?? undefined,
        payerKey: p.payerKey,
        split: p.split?.map((s) => ({ payerKey: s.payerKey ?? "", cents: s.cents ?? 0 })),
        attachmentCount: p.attachmentCount ?? 0,
        snoozedUntil: p.snoozedUntil ?? undefined,
        note: p.note ?? undefined,
      }),
    ),
    events: events.map((e) => ({
      id: e._id.toString(),
      kind: e.kind,
      title: e.title,
      date: e.date,
      startTime: e.startTime ?? null,
      city: e.venue?.city ?? null,
      venueName: e.venue?.name ?? null,
      guestCount: e.guestCount ?? null,
    })),
  };
});

export type BudgetData = NonNullable<Awaited<ReturnType<typeof getBudgetData>>>;

/** Props for the Add expense form (page and pop-up). Default payer is your own side when it's one of the payers. */
export async function getAddExpenseData(
  weddingId: string,
  side: string | null | undefined,
  category?: string | string[],
  vendor?: string | string[],
  event?: string | string[],
) {
  const data = await getBudgetData(weddingId);
  if (!data) return null;
  const payers = data.wedding.payers;
  const vendorRow =
    typeof vendor === "string" && /^[a-f0-9]{24}$/.test(vendor)
      ? await Vendor.findOne({ _id: vendor, weddingId, deletedAt: null }).select("name categoryId").lean()
      : null;
  const pick = vendorRow ? vendorRow.categoryId.toString() : typeof category === "string" ? category : undefined;
  // For a vendor, whoever paid it last is the best guess; otherwise your own side.
  const lastPayer = vendorRow
    ? data.payments.filter((p) => p.vendorId === vendorRow._id.toString()).at(-1)?.payerKey
    : undefined;
  return {
    initialVendor: vendorRow ? { id: vendorRow._id.toString(), name: vendorRow.name } : undefined,
    weddingId,
    categories: data.categories.map((c) => ({ id: c.id, name: c.name, key: c.key })),
    payers,
    defaultPayer:
      (lastPayer && (lastPayer === "shared" || payers.some((p) => p.key === lastPayer)) ? lastPayer : undefined) ??
      payers.find((p) => p.key === side)?.key ??
      payers[0]?.key ??
      "couple",
    initialCategoryId: data.categories.some((c) => c.id === pick) ? pick : undefined,
    events: data.events.map((e) => ({ id: e.id, title: e.title })),
    initialEventId: data.events.some((e) => e.id === event) ? (event as string) : undefined,
  };
}
