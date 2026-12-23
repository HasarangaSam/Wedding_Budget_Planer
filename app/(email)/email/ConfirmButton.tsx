"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Petals } from "@/components/ui/Petals";
import { confirmEmailAction, confirmUnsubscribe } from "@/lib/actions/email-links";

type Result = { state: string; doneNote?: string };

/** The only thing on these pages that changes data: a POST (Server Action) after a tap. */
export function ConfirmButton({ token, kind, label, doneText, openHref }: { token: string; kind: "action" | "unsub"; label: string; doneText: string; openHref?: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  if (result?.state === "done") {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="relative rounded-2xl bg-green-soft px-4 py-3 text-[16px] font-bold text-green-ink [animation:pop-in_360ms_var(--ease-out-soft)_both]">
          {kind === "action" && (
            <span className="absolute top-1/2 left-6">
              <Petals count={10} spread={56} />
            </span>
          )}
          {doneText}
        </p>
        {openHref && (
          <Link href={openHref} className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-kandyan-red px-6 font-bold text-kandyan-red no-underline">
            Open MangalaMate
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {result && (
        <p role="alert" className="rounded-2xl border border-amber-line bg-amber-soft px-4 py-3 font-bold text-amber-ink">
          That didn&apos;t work. The link may have expired; open the app instead.
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(kind === "action" ? await confirmEmailAction(token) : await confirmUnsubscribe(token)))}
        className="min-h-12 rounded-full bg-kandyan-red px-6 text-[17px] font-bold text-white disabled:opacity-60"
      >
        {pending ? "One moment…" : label}
      </button>
    </div>
  );
}
