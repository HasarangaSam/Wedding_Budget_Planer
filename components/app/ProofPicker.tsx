"use client";

import { useRef, useState } from "react";
import { removeFile, setFileKind } from "@/lib/actions/files";
import { ACCEPT, FILE_KINDS, KIND_LABEL, MAX_PER_PAYMENT, type FileKind } from "@/lib/files";
import { uploadProof, type Uploaded } from "@/lib/upload-client";

type Item = Uploaded & { local?: string };

/**
 * "Take a photo" / "Screenshot or PDF". Uploads straight away (signed by the server) and shows thumbnails.
 * Without a paymentId the files wait unlinked and the parent passes their ids when it saves.
 */
export function ProofPicker({
  weddingId,
  paymentId,
  vendorId,
  initial = [],
  onChange,
  compact,
  hideList,
}: {
  weddingId: string;
  paymentId?: string;
  vendorId?: string;
  initial?: Uploaded[];
  onChange?: (files: Uploaded[]) => void;
  compact?: boolean;
  /** The Receipts page shows new files in its own grid instead. */
  hideList?: boolean;
}) {
  const [files, setFiles] = useState<Item[]>(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  const update = (next: Item[]) => {
    setFiles(next);
    onChange?.(next);
  };

  async function add(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    const room = hideList ? MAX_PER_PAYMENT : MAX_PER_PAYMENT - files.length;
    const chosen = Array.from(list).slice(0, room);
    if (list.length > room) setError(`Up to ${MAX_PER_PAYMENT} files per payment.`);
    let current = files;
    for (const file of chosen) {
      setBusy((b) => b + 1);
      const res = await uploadProof(weddingId, file, { paymentId, vendorId });
      setBusy((b) => b - 1);
      if (!res.ok) {
        setError(res.error);
        continue;
      }
      current = [...current, res.file];
      update(current);
    }
    if (camera.current) camera.current.value = "";
    if (picker.current) picker.current.value = "";
  }

  async function remove(id: string) {
    const res = await removeFile(weddingId, id);
    if (!res.ok) return setError(res.error);
    update(files.filter((f) => f.id !== id));
  }

  async function changeKind(id: string, kind: FileKind) {
    update(files.map((f) => (f.id === id ? { ...f, kind } : f)));
    const res = await setFileKind(weddingId, id, kind);
    if (!res.ok) setError(res.error);
  }

  const btn = "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gold-deep bg-white px-3 text-sm font-bold text-ink disabled:opacity-50";
  const full = !hideList && files.length >= MAX_PER_PAYMENT;

  return (
    <div className="flex flex-col gap-2.5">
      {!compact && <span className="text-[13px] font-extrabold text-muted-ink">Proof (optional): receipt or bank screenshot</span>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={full || busy > 0} onClick={() => camera.current?.click()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 10a3 3 0 1 0 0 6 3 3 0 1 0 0-6z" />
          </svg>
          Take a photo
        </button>
        <button type="button" className={btn} disabled={full || busy > 0} onClick={() => picker.current?.click()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15l3-3 3 3" />
          </svg>
          Screenshot or PDF
        </button>
        <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => add(e.target.files)} />
        <input
          ref={picker}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          aria-label="Choose receipt or bank screenshot files"
          onChange={(e) => add(e.target.files)}
        />
      </div>
      {busy > 0 && (
        <span role="status" className="text-sm font-bold text-gold-ink">
          Uploading{busy > 1 ? ` ${busy} files` : ""}…
        </span>
      )}
      {error && (
        <span role="alert" className="text-sm font-bold text-amber-ink">
          {error}
        </span>
      )}
      {files.length > 0 && !hideList && (
        <ul className="flex flex-col gap-2">
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-ivory p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- member-checked redirect to a signed URL */}
              <img src={`/api/files/${f.id}?v=thumb`} alt="" width={44} height={58} className="h-[58px] w-11 flex-none rounded-lg bg-sandal object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-sm font-bold">{f.name}</span>
                <select
                  aria-label={`What is ${f.name}?`}
                  value={f.kind}
                  onChange={(e) => changeKind(f.id, e.target.value as FileKind)}
                  className="min-h-9 self-start rounded-lg border border-gold-line bg-white px-2 text-xs font-bold"
                >
                  {FILE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => remove(f.id)}
                aria-label={`Remove ${f.name}`}
                className="flex size-11 flex-none items-center justify-center rounded-full text-muted-ink hover:bg-white"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
