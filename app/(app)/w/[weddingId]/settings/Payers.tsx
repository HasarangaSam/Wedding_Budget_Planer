"use client";

import { useState, useTransition } from "react";
import { FormAlert } from "@/components/auth/fields";
import { updatePayers } from "@/lib/actions/settings";
import { MAX_PAYERS } from "@/lib/validation/settings";

type Row = { id: string; key?: string; label: string };
const DOT: Record<string, string> = { "kandyan-red": "bg-kandyan-red", "antique-gold": "bg-antique-gold", charcoal: "bg-charcoal", "betel-green": "bg-betel-green" };

/** Who pays for what: rename, add (e.g. "Uncle Sunil") or remove payers. */
export function Payers({ weddingId, initial }: { weddingId: string; initial: { key: string; label: string; color?: string }[] }) {
  const [rows, setRows] = useState<Row[]>(initial.map((p) => ({ id: p.key, key: p.key, label: p.label })));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const colorOf = (key?: string) => DOT[initial.find((p) => p.key === key)?.color ?? ""] ?? "bg-gold-line-strong";
  const edit = (next: Row[]) => {
    setRows(next);
    setMsg(null);
  };

  function save() {
    start(async () => {
      const res = await updatePayers(weddingId, rows.map(({ key, label }) => ({ key, label })));
      if (res.ok) setMsg({ ok: true, text: res.data.message });
      else {
        // Put the saved list back, so what's on screen matches what's stored.
        setRows(initial.map((p) => ({ id: p.key, key: p.key, label: p.label })));
        setMsg({ ok: false, text: res.error });
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {msg && !msg.ok && <FormAlert>{msg.text}</FormAlert>}
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <li key={r.id} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3.5 flex-none rounded-full ${colorOf(r.key)}`} />
            <label className="sr-only" htmlFor={`payer-${r.id}`}>
              Payer {i + 1} name
            </label>
            <input
              id={`payer-${r.id}`}
              value={r.label}
              maxLength={40}
              onChange={(e) => edit(rows.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))}
              className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-gold-line bg-white px-4 outline-none focus:border-antique-gold"
            />
            <button
              type="button"
              aria-label={`Remove ${r.label || "this payer"}`}
              disabled={rows.length === 1}
              onClick={() => edit(rows.filter((x) => x.id !== r.id))}
              className="flex size-11 flex-none items-center justify-center rounded-full text-xl text-muted-ink hover:bg-sandal disabled:opacity-30"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        {rows.length < MAX_PAYERS && (
          <button
            type="button"
            onClick={() => edit([...rows, { id: `new-${Date.now()}`, label: "" }])}
            className="min-h-11 rounded-full border-2 border-dashed border-gold-line-strong px-4 text-sm font-bold text-gold-ink"
          >
            + Add a payer
          </button>
        )}
        <button type="button" disabled={pending} onClick={save} className="min-h-11 rounded-full bg-kandyan-red px-5 text-sm font-extrabold text-white disabled:opacity-60">
          {pending ? "Saving…" : "Save payers"}
        </button>
        {msg?.ok && (
          <span role="status" className="font-bold text-green-ink">
            {msg.text}
          </span>
        )}
      </div>
    </div>
  );
}
