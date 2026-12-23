"use server";

import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connectDb } from "@/lib/db";
import { Category, Member, Wedding, WeddingEvent } from "@/lib/models";
import { buildCategories, type WeddingStyle } from "@/lib/budget-templates";
import { addDays, daysUntil, parseLocalDate } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { TRY_KEY } from "@/lib/try-budget";
import { requireUser } from "@/lib/session";
import { EXTRA_EVENTS, PAYER_OPTIONS, onboardingSchema } from "@/lib/validation/wedding";
import type { ActionResult } from "./result";

/** Onboarding: creates the wedding, the owner membership, starter categories and events, then opens the dashboard. */
export async function createWedding(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your answers." };
  const a = parsed.data;

  const weddingDate = parseLocalDate(a.weddingDate)!;
  const days = daysUntil(weddingDate);
  if (days < 0) return { ok: false, error: "That date has passed. Please pick your wedding date." };
  if (days > 365 * 5) return { ok: false, error: "That's more than 5 years away. Please check the year." };
  const totalBudgetCents = parseAmount(a.totalBudget)!;

  await connectDb();
  const wedding = await Wedding.create({
    coupleNames: { partnerA: a.yourName, partnerB: a.partnerName },
    style: a.style,
    weddingDate,
    poruwaTime: a.poruwaTime || undefined,
    totalBudgetCents,
    guestEstimate: a.guests,
    payers: PAYER_OPTIONS.filter((p) => a.payers.includes(p.key)).map(({ key, label, color }) => ({ key, label, color })),
    createdBy: user.id,
  });
  const weddingId = wedding._id;

  try {
    await Member.create({
      weddingId,
      userId: user.id,
      role: "owner",
      displayName: a.yourName,
      side: a.side === "planner" ? "planner" : a.side,
    });
    await Category.insertMany(buildCategories(a.style as WeddingStyle, totalBudgetCents).map((c) => ({ ...c, weddingId })));
    const extras = EXTRA_EVENTS.filter((e) => a.events.some((x) => x.kind === e.kind));
    const events = [
      ...extras.map((e) => ({
        kind: e.kind,
        title: e.title,
        date: parseLocalDate(a.events.find((x) => x.kind === e.kind)!.date) ?? addDays(weddingDate, e.offsetDays),
      })),
      {
        kind: "wedding",
        title: a.style === "sinhala-buddhist" ? "Wedding day (Poruwa)" : "Wedding day",
        date: weddingDate,
        startTime: a.poruwaTime || undefined,
        guestCount: a.guests,
      },
    ]
      .sort((x, y) => x.date.getTime() - y.date.getTime())
      .map((e, i) => ({ ...e, weddingId, sortOrder: i }));
    await WeddingEvent.insertMany(events);
  } catch (error) {
    // No multi-document transactions on a standalone local MongoDB: undo by hand.
    await Promise.all([
      Member.deleteMany({ weddingId }),
      Category.deleteMany({ weddingId }),
      WeddingEvent.deleteMany({ weddingId }),
      Wedding.deleteOne({ _id: weddingId }),
    ]);
    console.error("createWedding failed", { userId: user.id, error: (error as Error).message });
    return { ok: false, error: "We couldn't save your wedding just now. Please try again." };
  }

  (await cookies()).delete(TRY_KEY); // the landing page try-out has done its job
  redirect(`/w/${weddingId.toString()}`);
}
