"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Category, Payment, Vendor, Wedding } from "@/lib/models";
import { logActivity } from "@/lib/activity";
import { linkUploads } from "@/lib/attachments";
import { SHARED, splitEqually } from "@/lib/budget";
import { formatDate, localDate, parseLocalDate } from "@/lib/dates";
import { SNOOZE_DAYS, snoozeUntil } from "@/lib/timeline";
import { formatLKR } from "@/lib/money";
import { fieldErrors } from "@/lib/validation/auth";
import { addPaymentSchema, DEFAULT_LABEL } from "@/lib/validation/payment";
import { requireMember } from "@/lib/permissions";
import type { ActionResult } from "./result";

/** One tap "Mark paid": paid today (Colombo date). Editors and owners only. */
export async function markPaid(weddingId: string, paymentId: string): Promise<ActionResult> {
  const { user } = await requireMember(weddingId, "editor");
  if (!isValidObjectId(paymentId)) return { ok: false, error: "We couldn't find that payment." };
  await connectDb();
  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, weddingId, deletedAt: null, status: "planned" },
    { $set: { status: "paid", paidAt: localDate(), paidMarkedBy: user.id } },
  ).lean();
  if (!payment) return { ok: false, error: "That payment is already paid or was removed." };
  const [vendor, category] = await Promise.all([
    payment.vendorId ? Vendor.findById(payment.vendorId).select("name").lean() : null,
    Category.findById(payment.categoryId).select("name").lean(),
  ]);
  await logActivity(
    weddingId,
    user.id,
    "payment.paid",
    { type: "payment", id: paymentId, label: `${vendor?.name ?? category?.name ?? "Payment"} · ${payment.label}` },
    payment.amountCents,
  );
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}

/** Save an expense from the Add screen. "Shared" splits it equally between all payers. */
export async function addPayment(
  weddingId: string,
  input: unknown,
): Promise<ActionResult<{ message: string }, Partial<Record<string, string>>>> {
  const { user } = await requireMember(weddingId, "editor");
  const parsed = addPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  await connectDb();
  const vendor = v.vendorId ? await Vendor.findOne({ _id: v.vendorId, weddingId, deletedAt: null }).select("name categoryId").lean() : null;
  if (v.vendorId && !vendor) return { ok: false, error: "We couldn't find that vendor." };
  const categoryId = vendor ? vendor.categoryId.toString() : v.categoryId; // a vendor's payments stay in its category
  const [wedding, category] = await Promise.all([
    Wedding.findById(weddingId).select("payers").lean(),
    Category.findOne({ _id: categoryId, weddingId }).select("name").lean(),
  ]);
  if (!wedding || !category) return { ok: false, error: "We couldn't find that category.", fields: { categoryId: "Pick a category." } };
  const payerKeys = wedding.payers.map((p) => p.key);
  if (v.payerKey !== SHARED && !payerKeys.includes(v.payerKey)) {
    return { ok: false, error: "Pick who's paying.", fields: { payerKey: "Pick who's paying." } };
  }
  const date = parseLocalDate(v.date)!;
  const paid = v.status !== "due";
  const created = await Payment.create({
    weddingId,
    categoryId,
    vendorId: vendor?._id,
    label: v.label || DEFAULT_LABEL[v.status],
    amountCents: v.amountCents,
    status: paid ? "paid" : "planned",
    ...(paid ? { paidAt: date, paidMarkedBy: user.id } : { dueDate: date }),
    payerKey: v.payerKey,
    split: v.payerKey === SHARED ? splitEqually(v.amountCents, payerKeys) : undefined,
    note: v.note || undefined,
    createdBy: user.id,
  });
  if (v.attachmentIds?.length) await linkUploads(weddingId, user.id, created._id.toString(), v.attachmentIds);
  const label = `${vendor?.name ?? category.name} · ${created.label}`;
  await logActivity(weddingId, user.id, paid ? "payment.paid" : "payment.created", { type: "payment", id: created._id.toString(), label }, v.amountCents);
  revalidatePath(`/w/${weddingId}`, "layout");
  const amount = formatLKR(v.amountCents);
  return {
    ok: true,
    data: { message: paid ? `${amount} for ${category.name} is saved.` : `${amount} for ${category.name} is saved as due.` },
  };
}

/** "Remind me later": no reminder emails until the chosen day. The due date doesn't change. */
export async function snoozePayment(weddingId: string, paymentId: string, days: number): Promise<ActionResult<{ message: string }>> {
  const { user } = await requireMember(weddingId, "editor");
  if (!isValidObjectId(paymentId) || !SNOOZE_DAYS.includes(days as (typeof SNOOZE_DAYS)[number])) {
    return { ok: false, error: "We couldn't snooze that." };
  }
  await connectDb();
  const until = snoozeUntil(days);
  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, weddingId, deletedAt: null, status: "planned" },
    { $set: { snoozedUntil: until } },
  ).lean();
  if (!payment) return { ok: false, error: "That payment is already paid or was removed." };
  await logActivity(weddingId, user.id, "payment.snoozed", { type: "payment", id: paymentId, label: payment.label }, payment.amountCents);
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { message: `Okay, we'll remind you again on ${formatDate(until)}.` } };
}
