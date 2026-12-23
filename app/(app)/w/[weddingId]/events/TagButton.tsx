"use client";

import { useTransition } from "react";
import { tagPayment } from "@/lib/actions/events";

/** Tag a payment to this event, or take the tag off. */
export function TagButton({ weddingId, paymentId, eventId, label, name }: { weddingId: string; paymentId: string; eventId: string | null; label: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`${label}: ${name}`}
      onClick={() => start(async () => void (await tagPayment(weddingId, paymentId, eventId)))}
      className={`min-h-11 flex-none rounded-full px-4 text-sm font-bold disabled:opacity-60 ${eventId ? "border-2 border-betel-green bg-white text-betel-green hover:bg-green-soft" : "text-muted-ink underline"}`}
    >
      {pending ? "…" : label}
    </button>
  );
}
