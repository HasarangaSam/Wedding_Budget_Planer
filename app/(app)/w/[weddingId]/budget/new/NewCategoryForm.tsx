"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addCategory } from "@/lib/actions/budget";
import { Field, FormAlert } from "@/components/auth/fields";
import { AmountField } from "@/components/money/AmountField";

export function NewCategoryForm({ weddingId, cushionCents }: { weddingId: string; cushionCents: number | null }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [fromCushion, setFromCushion] = useState(cushionCents !== null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex max-w-[560px] flex-col gap-4 rounded-card border border-gold-line bg-white p-5 shadow-gold"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await addCategory(weddingId, { name, amount, fromCushion: fromCushion && cushionCents !== null });
          if (!res.ok) return setError(res.error);
          router.push(`/w/${weddingId}/budget/${res.data.id}`);
        });
      }}
    >
      <Field label="Name" placeholder="e.g. Dancers" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus />
      <AmountField label="Planned amount (optional)" value={amount} onChange={setAmount} allowZero />
      {cushionCents !== null && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-bold">
          <input type="checkbox" checked={fromCushion} onChange={(e) => setFromCushion(e.target.checked)} className="size-5 accent-kandyan-red" />
          Take it from the safety cushion
        </label>
      )}
      {error && <FormAlert>{error}</FormAlert>}
      <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-kandyan-red px-6 font-bold text-white disabled:opacity-60">
        {pending ? "Adding…" : "Add category"}
      </button>
    </form>
  );
}
