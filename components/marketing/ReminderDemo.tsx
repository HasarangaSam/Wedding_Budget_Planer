"use client";

import Image from "next/image";
import { useState } from "react";
import { Petals } from "@/components/ui/Petals";

/**
 * A reminder email you can press. In the real email these buttons open MangalaMate on a confirm
 * page (email links never change data on their own); here they just show what happens next.
 */
export function ReminderDemo() {
  const [state, setState] = useState<"due" | "paid" | "snoozed">("due");

  return (
    <div className="mx-auto w-full max-w-[460px] overflow-hidden rounded-card border border-gold-line bg-ivory shadow-[0_30px_60px_-34px_rgb(110_74_14/0.6)]">
      <div className="flex items-center gap-3 border-b border-gold-line bg-white px-4 py-3">
        <Image src="/images/mate-bell.png" alt="" width={40} height={40} className="size-10" />
        <span className="min-w-0 text-[13px] leading-tight">
          <b className="block">MangalaMate</b>
          <span className="text-muted-ink">to Nimali and Kasun, 7:30 AM</span>
        </span>
      </div>
      <div className="flex flex-col gap-3 p-5">
        <b className="text-[17px] leading-snug">Rs. 150,000 to Shiran Photography is due in 7 days</b>
        <span className="text-[15px] text-muted-ink">Hi Nimali! Your photography balance is due on 30 Dec. You&apos;ve already paid Rs. 250,000.</span>
        <div className="relative rounded-2xl border border-gold-line bg-white p-4" aria-live="polite">
          <span className="text-[13px] font-bold text-muted-ink">Shiran Photography, balance</span>
          <b className="block font-display text-[30px]">Rs. 150,000</b>
          {state === "due" ? (
            <div className="mt-2 flex gap-2 text-[15px] font-bold">
              <button type="button" onClick={() => setState("paid")} className="min-h-11 flex-1 rounded-full bg-kandyan-red text-white transition-transform active:scale-[0.97]">
                Mark as paid
              </button>
              <button
                type="button"
                onClick={() => setState("snoozed")}
                className="min-h-11 flex-1 rounded-full border-2 border-kandyan-red text-kandyan-red transition-transform active:scale-[0.97]"
              >
                Snooze 3 days
              </button>
            </div>
          ) : (
            <div className="relative mt-2 flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-bold [animation:pop-in_360ms_var(--ease-spring)_both] max-sm:flex-col max-sm:items-start"
              style={{ background: state === "paid" ? "var(--color-green-soft)" : "var(--color-gold-soft)", color: state === "paid" ? "var(--color-green-ink)" : "var(--color-gold-ink)" }}
            >
              {state === "paid" ? "Marked as paid. Your budget ring just moved." : "Snoozed. We'll remind you again on Saturday."}
              {state === "paid" && <Petals count={12} spread={80} />}
              <button type="button" onClick={() => setState("due")} className="min-h-11 flex-none rounded-full px-3 text-[14px] underline">
                Try again
              </button>
            </div>
          )}
        </div>
        <p className="text-[13px] text-muted-ink">In the real email, these buttons open MangalaMate so you can check and confirm.</p>
      </div>
    </div>
  );
}
