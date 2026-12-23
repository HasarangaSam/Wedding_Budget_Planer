"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Category, Payment, Wedding } from "@/lib/models";
import { SHARED, splitEqually } from "@/lib/budget";
import { localDate, parseLocalDate } from "@/lib/dates";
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
  const res = await Payment.updateOne(
    { _id: paymentId, weddingId, deletedAt: null, status: "planned" },
    { $set: { status: "paid", paidAt: localDate(), paidMarkedBy: user.id } },
  );
  if (res.matchedCount === 0) return { ok: false, error: "That payment is already paid or was removed." };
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
  const [wedding, category] = await Promise.all([
    Wedding.findById(weddingId).select("payers").lean(),
    Category.findOne({ _id: v.categoryId, weddingId }).select("name").lean(),
  ]);
  if (!wedding || !category) return { ok: false, error: "We couldn't find that category.", fields: { categoryId: "Pick a category." } };
  const payerKeys = wedding.payers.map((p) => p.key);
  if (v.payerKey !== SHARED && !payerKeys.includes(v.payerKey)) {
    return { ok: false, error: "Pick who's paying.", fields: { payerKey: "Pick who's paying." } };
  }
  const date = parseLocalDate(v.date)!;
  const paid = v.status !== "due";
  await Payment.create({
    weddingId,
    categoryId: v.categoryId,
    label: v.label || DEFAULT_LABEL[v.status],
    amountCents: v.amountCents,
    status: paid ? "paid" : "planned",
    ...(paid ? { paidAt: date, paidMarkedBy: user.id } : { dueDate: date }),
    payerKey: v.payerKey,
    split: v.payerKey === SHARED ? splitEqually(v.amountCents, payerKeys) : undefined,
    note: v.note || undefined,
    createdBy: user.id,
  });
  revalidatePath(`/w/${weddingId}`, "layout");
  const amount = formatLKR(v.amountCents);
  return {
    ok: true,
    data: { message: paid ? `${amount} for ${category.name} is saved.` : `${amount} for ${category.name} is saved as due.` },
  };
}
