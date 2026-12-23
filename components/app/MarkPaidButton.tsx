"use client";

import { useState, useTransition } from "react";
import { markPaid } from "@/lib/actions/payments";

/** Small "Mark paid" button for payment rows. The page refreshes from the server when it's done. */
export function MarkPaidButton({ weddingId, paymentId }: { weddingId: string; paymentId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await markPaid(weddingId, paymentId);
            if (!res.ok) setError(res.error);
          })
        }
        className="min-h-11 flex-none rounded-full border-2 border-betel-green bg-white px-3.5 text-[13px] font-extrabold text-betel-green disabled:opacity-60"
      >
        {pending ? "Saving…" : "Mark paid"}
      </button>
      {error && (
        <span role="alert" className="text-xs font-bold text-amber-ink">
          {error}
        </span>
      )}
    </span>
  );
}
