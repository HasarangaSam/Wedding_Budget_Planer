"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Payment } from "@/lib/models";
import { localDate } from "@/lib/dates";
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
