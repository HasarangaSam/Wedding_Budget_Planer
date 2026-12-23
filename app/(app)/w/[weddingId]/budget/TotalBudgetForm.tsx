"use client";

import { useState, useTransition } from "react";
import { updateTotalBudget } from "@/lib/actions/budget";
import { AmountField } from "@/components/money/AmountField";

/** "Change total budget": tucked away until needed. The difference goes to the safety cushion. */
export function TotalBudgetForm({ weddingId, totalText }: { weddingId: string; totalText: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(totalText);
  const [error, setError] = useState<string | undefined>();
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <div className="-mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center text-[15px] font-bold text-kandyan-red underline">
          Change total budget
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
      className="flex max-w-[520px] flex-col gap-3 rounded-card border border-gold-line bg-white p-5 shadow-gold"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateTotalBudget(weddingId, value);
          if (!res.ok) return setError(res.error);
          setError(undefined);
          setDone(res.data.message);
          setOpen(false);
        });
      }}
    >
      <AmountField label="New total budget" value={value} onChange={setValue} error={error} autoFocus />
      <p className="text-[13px] text-muted-ink">The difference goes into (or comes out of) your safety cushion, so your categories stay as they are.</p>
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-kandyan-red px-6 font-bold text-white disabled:opacity-60">
          {pending ? "Saving…" : "Save total"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-12 rounded-full border-2 border-gold-line-strong bg-white px-5 font-bold text-kandyan-red">
          Cancel
        </button>
      </div>
    </form>
  );
}
