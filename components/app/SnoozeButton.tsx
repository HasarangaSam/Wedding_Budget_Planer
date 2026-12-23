"use client";

import { useState, useTransition } from "react";
import { snoozePayment } from "@/lib/actions/payments";

const OPTIONS = [
  { days: 1, label: "Tomorrow" },
  { days: 3, label: "In 3 days" },
  { days: 7, label: "In a week" },
];

/** "Remind me later" for a payment that's due soon or late. */
export function SnoozeButton({ weddingId, paymentId }: { weddingId: string; paymentId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  if (message) {
    return (
      <span role="status" className="text-xs font-bold text-green-ink">
        {message}
      </span>
    );
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className="min-h-11 flex-none rounded-full px-3 text-[13px] font-bold text-muted-ink underline"
      >
        Remind me later
      </button>
    );
  }
  return (
    <div role="group" aria-label="Remind me" className="flex flex-wrap items-center gap-1.5">
      {OPTIONS.map((o) => (
        <button
          key={o.days}
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await snoozePayment(weddingId, paymentId, o.days);
              setMessage(res.ok ? res.data.message : res.error);
            })
          }
          className="min-h-11 rounded-full border-2 border-gold-line-strong bg-white px-3 text-xs font-bold disabled:opacity-60"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
