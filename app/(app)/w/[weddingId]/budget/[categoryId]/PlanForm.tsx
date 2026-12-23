"use client";

import { useState, useTransition } from "react";
import { updateCategoryPlan } from "@/lib/actions/budget";
import { AmountField } from "@/components/money/AmountField";
import { formatLKR, parseAmount } from "@/lib/money";

/** Change this category's plan. By default the difference comes from (or goes back to) the safety cushion. */
export function PlanForm({
  weddingId,
  categoryId,
  isCushion,
  plannedCents,
  suggestedCents,
  cushionCents,
}: {
  weddingId: string;
  categoryId: string;
  isCushion: boolean;
  plannedCents: number;
  suggestedCents: number | null;
  cushionCents: number | null;
}) {
  const toText = (cents: number) => formatLKR(cents).replace("Rs. ", "");
  const [open, setOpen] = useState(suggestedCents !== null);
  const [value, setValue] = useState(toText(suggestedCents ?? plannedCents));
  const [fromCushion, setFromCushion] = useState(cushionCents !== null);
  const [error, setError] = useState<string | undefined>();
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const next = value.trim() === "0" ? 0 : parseAmount(value);
  const diff = next === null ? 0 : next - plannedCents;
  let preview = "";
  if (next !== null && diff !== 0) {
    if (fromCushion && cushionCents !== null) {
      const take = diff > 0 ? Math.min(diff, cushionCents) : diff;
      preview = `Safety cushion: ${formatLKR(cushionCents)} → ${formatLKR(cushionCents - take)}`;
      if (diff > cushionCents) preview += `. The other ${formatLKR(diff - cushionCents)} raises your total budget.`;
    } else {
      preview = `Your total budget goes ${diff > 0 ? "up" : "down"} by ${formatLKR(Math.abs(diff))}.`;
    }
  }

  if (!open) {
    return (
      <div className="-mt-1 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center text-[15px] font-bold text-kandyan-red underline">
          Change the planned amount
        </button>
        {done && (
          <span role="status" className="text-sm font-bold text-green-ink">
            {done}
          </span>
        )}
      </div>
    );
  }

  return (
    <form
      className="flex max-w-[560px] flex-col gap-3 rounded-card border border-gold-line bg-white p-5 shadow-gold"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateCategoryPlan(weddingId, categoryId, { amount: value, fromCushion: fromCushion && cushionCents !== null });
          if (!res.ok) return setError(res.error);
          setError(undefined);
          setDone(res.data.message);
          setOpen(false);
        });
      }}
    >
      {suggestedCents !== null && (
        <p className="rounded-2xl bg-amber-soft px-4 py-3 text-sm font-bold text-amber-ink">
          You&apos;ve booked {formatLKR(suggestedCents)} here. Raise the plan to match?
        </p>
      )}
      <AmountField label="Planned amount" value={value} onChange={setValue} error={error} allowZero autoFocus />
      {!isCushion && cushionCents !== null && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-bold">
          <input type="checkbox" checked={fromCushion} onChange={(e) => setFromCushion(e.target.checked)} className="size-5 accent-kandyan-red" />
          Use the safety cushion for the difference
        </label>
      )}
      {preview && <p className="text-[13px] font-bold text-gold-ink">{preview}</p>}
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-kandyan-red px-6 font-bold text-white disabled:opacity-60">
          {pending ? "Saving…" : "Save plan"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-12 rounded-full border-2 border-gold-line-strong bg-white px-5 font-bold text-kandyan-red">
          Cancel
        </button>
      </div>
    </form>
  );
}
