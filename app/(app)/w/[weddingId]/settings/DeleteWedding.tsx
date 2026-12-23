"use client";

import { useState, useTransition } from "react";
import { deleteWedding } from "@/lib/actions/settings";
import { DELETE_WORD, isDeleteConfirmed } from "@/lib/validation/settings";

export function DeleteWedding({ weddingId, summary }: { weddingId: string; summary: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 w-fit rounded-full border-2 border-amber-line px-5 text-sm font-bold text-amber-ink">
        Delete this wedding…
      </button>
    );

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-amber-line bg-amber-soft p-4 [animation:pop-in_260ms_var(--ease-out-soft)_both]">
      <b className="text-amber-ink">This can&apos;t be undone.</b>
      <p className="text-[15px] text-ink">
        It removes {summary}, and everyone&apos;s access, for good. Download the spreadsheet first if you want to keep a copy.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-extrabold text-muted-ink">
          Type <b className="text-ink">{DELETE_WORD}</b> to confirm
        </span>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="min-h-12 rounded-2xl border-2 border-amber-line bg-white px-4 outline-none" />
      </label>
      {error && (
        <p role="alert" className="font-bold text-amber-ink">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!isDeleteConfirmed(typed) || pending}
          onClick={() =>
            start(async () => {
              const res = await deleteWedding(weddingId, typed);
              if (res && !res.ok) setError(res.error);
            })
          }
          className="min-h-12 rounded-full bg-amber-ink px-6 font-extrabold text-white disabled:opacity-40"
        >
          {pending ? "Deleting…" : "Delete forever"}
        </button>
        <button type="button" onClick={() => (setOpen(false), setTyped(""), setError(null))} className="min-h-12 rounded-full px-4 font-bold text-muted-ink underline">
          Keep it
        </button>
      </div>
    </div>
  );
}
