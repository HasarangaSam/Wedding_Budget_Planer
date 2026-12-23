"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ProofPicker } from "@/components/app/ProofPicker";
import { attachToPayment, removeFile, setFileKind } from "@/lib/actions/files";
import { FILE_KINDS, KIND_LABEL, type FileKind } from "@/lib/files";

/** Upload area on the Receipts page: refreshes the grid after each file. */
export function ReceiptsUploader({ weddingId, paymentId }: { weddingId: string; paymentId?: string }) {
  const router = useRouter();
  return <ProofPicker weddingId={weddingId} paymentId={paymentId} hideList compact onChange={() => router.refresh()} />;
}

/** Change what a file is, which payment it proves, or remove it. */
export function FileActions({
  weddingId,
  fileId,
  kind,
  paymentId,
  payments,
  closeHref,
}: {
  weddingId: string;
  fileId: string;
  kind: FileKind;
  paymentId: string | null;
  payments: { id: string; label: string }[];
  closeHref: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Something went wrong.");
      after?.();
      router.refresh();
    });

  const field = "min-h-11 w-full rounded-2xl border border-gold-line bg-white px-3 text-sm font-bold";
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-extrabold text-muted-ink">This file is a</span>
        <select className={field} defaultValue={kind} disabled={pending} onChange={(e) => run(() => setFileKind(weddingId, fileId, e.target.value))}>
          {FILE_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-extrabold text-muted-ink">Proof for</span>
        <select
          className={field}
          defaultValue={paymentId ?? ""}
          disabled={pending}
          onChange={(e) => run(() => attachToPayment(weddingId, fileId, e.target.value || null))}
        >
          <option value="">Not linked to a payment</option>
          {payments.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="text-sm font-bold text-amber-ink">
          {error}
        </p>
      )}
      {confirm ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-amber-soft p-3">
          <span className="text-sm font-bold text-amber-ink">Remove this file for everyone? You can&apos;t undo this.</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => removeFile(weddingId, fileId), () => router.push(closeHref))}
              className="min-h-11 flex-1 rounded-full bg-kandyan-red px-4 text-sm font-bold text-white disabled:opacity-60"
            >
              {pending ? "Removing…" : "Yes, remove"}
            </button>
            <button type="button" onClick={() => setConfirm(false)} className="min-h-11 flex-1 rounded-full border-2 border-gold-line-strong bg-white px-4 text-sm font-bold">
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="min-h-11 self-start rounded-full px-2 text-sm font-bold text-kandyan-red underline">
          Remove file
        </button>
      )}
    </div>
  );
}
