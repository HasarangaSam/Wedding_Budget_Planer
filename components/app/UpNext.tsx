"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { markPaid } from "@/lib/actions/payments";
import type { DueState } from "@/lib/dates";
import { Petals } from "@/components/ui/Petals";

export type UpNextItem = {
  id: string;
  title: string; // vendor or category
  label: string;
  amountText: string;
  mon: string;
  day: string;
  state: DueState;
  when: string; // "in 5 days", "3 days late"
};

/** "Up next" payments with one-tap Mark paid (optimistic: the row turns green straight away). */
export function UpNext({ weddingId, items, canEdit }: { weddingId: string; items: UpNextItem[]; canEdit: boolean }) {
  const [paid, setPaid] = useOptimistic<string[], string>([], (cur, id) => [...cur, id]);
  const [, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  function pay(item: UpNextItem) {
    startTransition(async () => {
      setPaid(item.id);
      const res = await markPaid(weddingId, item.id);
      setMessage(res.ok ? { tone: "good", text: `Lovely! ${item.amountText} to ${item.title} is paid.` } : { tone: "bad", text: res.error });
    });
  }

  const status = message && (
    <div
      role="status"
      className={`relative rounded-2xl px-3.5 py-2.5 text-sm font-bold [animation:pop-in_320ms_var(--ease-out-soft)_both] ${message.tone === "good" ? "bg-green-soft text-green-ink" : "bg-amber-soft text-amber-ink"}`}
    >
      {message.tone === "good" && (
        <span className="absolute top-1/2 left-5">
          <Petals count={8} spread={44} />
        </span>
      )}
      {message.text}
    </div>
  );

  // Paying the last one empties the list: keep the "Lovely!" message on screen.
  if (items.length === 0) {
    return (
      <>
        {status}
        <p className="rounded-[20px] bg-ivory p-4 text-[15px] leading-relaxed text-muted-ink">
          {message ? "All caught up. " : "Nothing to pay right now. "}
          {canEdit && (
            <Link href={`/w/${weddingId}/add`} className="font-bold text-kandyan-red underline">
              Add an expense
            </Link>
          )}
        </p>
      </>
    );
  }

  return (
    <>
      <ul className="stagger flex flex-col gap-2.5">
        {items.map((p) => {
          const isPaid = paid.includes(p.id);
          const late = p.state === "late" && !isPaid;
          return (
            <li key={p.id} className={`flex flex-wrap items-center gap-3 rounded-[20px] p-3 ${late ? "bg-amber-soft" : "bg-ivory"}`}>
              <div className="flex w-[52px] flex-none flex-col rounded-[14px] bg-white py-1.5 text-center">
                <span className="text-[11px] font-extrabold text-kandyan-red uppercase">{p.mon}</span>
                <span className="font-display text-[22px] leading-tight font-bold num">{p.day}</span>
              </div>
              <div className="flex min-w-0 flex-[1_1_150px] flex-col gap-0.5">
                <span className="text-[15px] font-bold">{p.title}</span>
                <span className="text-[13px] text-muted-ink">
                  {p.label} · <b className="num">{p.amountText}</b>
                </span>
                <span className={`text-[12px] font-bold ${late ? "text-amber-ink" : "text-muted-ink"}`}>{isPaid ? "Paid today" : `Due ${p.when}`}</span>
              </div>
              {isPaid ? (
                <span className="inline-flex min-h-10 flex-none items-center gap-1 rounded-full bg-green-soft px-3 text-[13px] font-extrabold text-betel-green">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  Paid
                </span>
              ) : (
                canEdit && (
                  <button
                    type="button"
                    onClick={() => pay(p)}
                    className="min-h-11 flex-none rounded-full border-2 border-betel-green bg-white px-3.5 text-[13px] font-extrabold text-betel-green"
                  >
                    Mark paid
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
      {status}
    </>
  );
}
