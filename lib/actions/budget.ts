"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { Category, Wedding } from "@/lib/models";
import { replan, retotal, type PlainCategory } from "@/lib/budget";
import { formatLKR, parseAmount } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import type { ActionResult } from "./result";

async function loadPlans(weddingId: string) {
  const [wedding, cats] = await Promise.all([
    Wedding.findById(weddingId).select("totalBudgetCents").lean(),
    Category.find({ weddingId, hidden: { $ne: true } }).select("key name icon plannedCents sortOrder").lean(),
  ]);
  const categories: PlainCategory[] = cats.map((c) => ({ id: c._id.toString(), key: c.key, name: c.name, icon: c.icon, plannedCents: c.plannedCents }));
  return { total: wedding?.totalBudgetCents ?? 0, categories, raw: cats };
}

async function applyChanges(weddingId: string, changes: { id: string; plannedCents: number }[], totalBudgetCents: number) {
  await Promise.all([
    ...changes.map((c) => Category.updateOne({ _id: c.id, weddingId }, { $set: { plannedCents: c.plannedCents } })),
    Wedding.updateOne({ _id: weddingId }, { $set: { totalBudgetCents } }),
  ]);
  revalidatePath(`/w/${weddingId}`, "layout");
}

const PlanInput = z.object({ amount: z.string().max(40), fromCushion: z.boolean() });

/** Change one category's planned amount; optionally balance it against the safety cushion. */
export async function updateCategoryPlan(weddingId: string, categoryId: string, input: unknown): Promise<ActionResult<{ message: string }>> {
  await requireMember(weddingId, "editor");
  const parsed = PlanInput.safeParse(input);
  if (!parsed.success || !isValidObjectId(categoryId)) return { ok: false, error: "Please check the amount." };
  const amount = parsed.data.amount.trim() === "0" ? 0 : parseAmount(parsed.data.amount);
  if (amount === null) return { ok: false, error: "Type an amount, like 350000 or 3.5L." };
  await connectDb();
  const { total, categories } = await loadPlans(weddingId);
  if (!categories.some((c) => c.id === categoryId)) return { ok: false, error: "We couldn't find that category." };
  const r = replan(categories, total, categoryId, amount, parsed.data.fromCushion);
  await applyChanges(weddingId, r.changes, r.totalBudgetCents);
  const message =
    r.totalBudgetCents !== total
      ? `Saved. Your total budget is now ${formatLKR(r.totalBudgetCents)}.`
      : r.fromCushionCents !== 0
        ? `Saved. ${formatLKR(Math.abs(r.fromCushionCents))} ${r.fromCushionCents > 0 ? "came from" : "went back to"} your safety cushion.`
        : "Saved.";
  return { ok: true, data: { message } };
}

/** Change the total budget; the difference goes into or out of the safety cushion. */
export async function updateTotalBudget(weddingId: string, amountText: string): Promise<ActionResult<{ message: string }>> {
  await requireMember(weddingId, "editor");
  const amount = parseAmount(String(amountText ?? ""));
  if (amount === null) return { ok: false, error: "Type an amount, like 50L or 5,000,000." };
  await connectDb();
  const { total, categories } = await loadPlans(weddingId);
  const r = retotal(categories, total, amount);
  if (!r) return { ok: false, error: "Your safety cushion can't cover that cut. Lower some categories first." };
  await applyChanges(weddingId, [{ id: r.cushionId, plannedCents: r.cushionCents }], r.totalBudgetCents);
  return { ok: true, data: { message: `Saved. Safety cushion is now ${formatLKR(r.cushionCents)}.` } };
}

const NewCategory = z.object({
  name: z.string().trim().min(1, "Give it a name.").max(40, "Up to 40 letters."),
  amount: z.string().max(40),
  fromCushion: z.boolean(),
});

/** Add a custom category (e.g. "Dancers") with a planned amount. */
export async function addCategory(weddingId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireMember(weddingId, "editor");
  const parsed = NewCategory.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const amount = parsed.data.amount.trim() === "" || parsed.data.amount.trim() === "0" ? 0 : parseAmount(parsed.data.amount);
  if (amount === null) return { ok: false, error: "Type an amount, like 100000 or 1L." };
  await connectDb();
  const { total, categories, raw } = await loadPlans(weddingId);
  if (categories.length >= 40) return { ok: false, error: "That's a lot of categories! Up to 40." };
  if (categories.some((c) => c.name.toLowerCase() === parsed.data.name.toLowerCase())) {
    return { ok: false, error: "You already have a category with that name." };
  }
  const cushion = raw.find((c) => c.key === "buffer");
  const created = await Category.create({
    weddingId,
    key: "custom",
    name: parsed.data.name,
    icon: "tag",
    plannedCents: 0,
    // Just before the safety cushion, which stays last.
    sortOrder: cushion ? cushion.sortOrder - 0.5 : raw.length,
  });
  const id = created._id.toString();
  if (amount > 0) {
    const withNew = [...categories, { id, key: "custom", name: parsed.data.name, icon: "tag", plannedCents: 0 }];
    const r = replan(withNew, total, id, amount, parsed.data.fromCushion);
    await applyChanges(weddingId, r.changes, r.totalBudgetCents);
  } else {
    revalidatePath(`/w/${weddingId}`, "layout");
  }
  return { ok: true, data: { id } };
}
