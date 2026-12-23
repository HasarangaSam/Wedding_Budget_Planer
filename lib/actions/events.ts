"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { parseLocalDate } from "@/lib/dates";
import { Payment, Wedding, WeddingEvent } from "@/lib/models";
import { requireMember } from "@/lib/permissions";
import { fieldErrors } from "@/lib/validation/auth";
import { eventSchema } from "@/lib/validation/event";
import type { ActionResult } from "./result";

type Fields = Partial<Record<string, string>>;

function toDoc(v: ReturnType<typeof eventSchema.parse>) {
  return {
    title: v.title,
    date: parseLocalDate(v.date)!,
    startTime: v.startTime,
    venue: v.venueName || v.city ? { name: v.venueName || undefined, city: v.city || undefined } : undefined,
    guestCount: v.guests || undefined,
  };
}

export async function addEvent(weddingId: string, input: unknown): Promise<ActionResult<{ id: string }, Fields>> {
  await requireMember(weddingId, "editor");
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  if (parsed.data.kind === "wedding") return { ok: false, error: "Your wedding day is already there. Edit it instead." };
  await connectDb();
  const count = await WeddingEvent.countDocuments({ weddingId });
  if (count >= 12) return { ok: false, error: "Up to 12 events." };
  const doc = await WeddingEvent.create({ weddingId, kind: parsed.data.kind, sortOrder: count, ...toDoc(parsed.data) });
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { id: doc._id.toString() } };
}

/** Edit an event. Moving the wedding day also moves the wedding date (and Poruwa time). */
export async function updateEvent(weddingId: string, eventId: string, input: unknown): Promise<ActionResult<{ message: string }, Fields>> {
  await requireMember(weddingId, "editor");
  if (!isValidObjectId(eventId)) return { ok: false, error: "We couldn't find that event." };
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  await connectDb();
  const event = await WeddingEvent.findOne({ _id: eventId, weddingId }).lean();
  if (!event) return { ok: false, error: "We couldn't find that event." };
  const isWedding = event.kind === "wedding";
  const doc = toDoc(parsed.data);
  await WeddingEvent.updateOne(
    { _id: eventId, weddingId },
    {
      $set: { ...doc, kind: isWedding ? "wedding" : parsed.data.kind === "wedding" ? event.kind : parsed.data.kind },
      $unset: { ...(doc.startTime ? {} : { startTime: 1 }), ...(doc.venue ? {} : { venue: 1 }), ...(doc.guestCount ? {} : { guestCount: 1 }) },
    },
  );
  if (isWedding) {
    await Wedding.updateOne(
      { _id: weddingId },
      doc.startTime ? { $set: { weddingDate: doc.date, poruwaTime: doc.startTime } } : { $set: { weddingDate: doc.date }, $unset: { poruwaTime: 1 } },
    );
  }
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { message: isWedding ? "Saved. Your countdown uses the new date." : "Saved." } };
}

/** Remove an event. Its payments stay, just untagged. The wedding day can't be removed. */
export async function deleteEvent(weddingId: string, eventId: string): Promise<ActionResult> {
  await requireMember(weddingId, "editor");
  if (!isValidObjectId(eventId)) return { ok: false, error: "We couldn't find that event." };
  await connectDb();
  const event = await WeddingEvent.findOne({ _id: eventId, weddingId }).select("kind").lean();
  if (!event) return { ok: false, error: "We couldn't find that event." };
  if (event.kind === "wedding") return { ok: false, error: "The wedding day stays. You can change its date instead." };
  await Payment.updateMany({ weddingId, eventId }, { $unset: { eventId: 1 } });
  await WeddingEvent.deleteOne({ _id: eventId, weddingId });
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}

/** Tag a payment to an event, or untag it (eventId null). */
export async function tagPayment(weddingId: string, paymentId: string, eventId: string | null): Promise<ActionResult> {
  await requireMember(weddingId, "editor");
  if (!isValidObjectId(paymentId) || (eventId && !isValidObjectId(eventId))) return { ok: false, error: "Something's not right. Please try again." };
  await connectDb();
  if (eventId && !(await WeddingEvent.exists({ _id: eventId, weddingId }))) return { ok: false, error: "We couldn't find that event." };
  const res = await Payment.updateOne({ _id: paymentId, weddingId, deletedAt: null }, eventId ? { $set: { eventId } } : { $unset: { eventId: 1 } });
  if (!res.matchedCount) return { ok: false, error: "We couldn't find that payment." };
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}
