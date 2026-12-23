"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { FormAlert } from "@/components/auth/fields";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { updateWeddingDetails } from "@/lib/actions/settings";
import { REMINDER_DAY_OPTIONS } from "@/lib/validation/settings";

const input = "min-h-12 w-full rounded-2xl border-2 border-gold-line bg-white px-4 outline-none focus:border-antique-gold aria-[invalid=true]:border-amber-line";
const label = "text-sm font-extrabold text-muted-ink";
const dayLabel = (d: number) => (d === 1 ? "1 day" : `${d} days`);

export function WeddingDetails({
  weddingId,
  initial,
  dateText,
  weddingEventHref,
}: {
  weddingId: string;
  initial: { partnerA: string; partnerB: string; guests: number; reminderDays: number[] };
  dateText: string;
  weddingEventHref: string | null;
}) {
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof v>) => {
    setV({ ...v, ...patch });
    setMsg(null);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await updateWeddingDetails(weddingId, v);
      if (res.ok) {
        setErrors({});
        setMsg({ ok: true, text: res.data.message });
      } else {
        setErrors(res.fields ?? {});
        setMsg({ ok: false, text: res.error });
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {msg && !msg.ok && <FormAlert>{msg.text}</FormAlert>}
      <div className="grid gap-3 sm:grid-cols-2">
        {(["partnerA", "partnerB"] as const).map((k, i) => (
          <label key={k} className="flex flex-col gap-1.5">
            <span className={label}>{i === 0 ? "Your name" : "Your partner's name"}</span>
            <input value={v[k]} onChange={(e) => set({ [k]: e.target.value })} maxLength={40} aria-invalid={Boolean(errors[k])} className={input} />
            {errors[k] && <span className="text-[13px] font-bold text-amber-ink">{errors[k]}</span>}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ivory px-4 py-3">
        <span className="flex flex-col">
          <span className={label}>Wedding date</span>
          <b>{dateText}</b>
        </span>
        {weddingEventHref && (
          <Link href={weddingEventHref} className="inline-flex min-h-11 items-center font-bold text-kandyan-red">
            Change it on the wedding day
          </Link>
        )}
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={label}>About how many guests?</span>
        <input type="number" inputMode="numeric" min={0} max={5000} value={v.guests} onChange={(e) => set({ guests: Number(e.target.value) })} aria-invalid={Boolean(errors.guests)} className={`${input} max-w-[200px]`} />
        {errors.guests && <span className="text-[13px] font-bold text-amber-ink">{errors.guests}</span>}
      </label>
      <div className="flex flex-col gap-1.5">
        <span className={label}>Remind us before a payment is due</span>
        <ChipRow label="Reminder days">
          {REMINDER_DAY_OPTIONS.map((d) => {
            const on = v.reminderDays.includes(d);
            return (
              <Chip key={d} size="sm" pressed={on} onClick={() => set({ reminderDays: on ? v.reminderDays.filter((x) => x !== d) : [...v.reminderDays, d] })}>
                {dayLabel(d)} before
              </Chip>
            );
          })}
        </ChipRow>
        <span className="text-[13px] text-muted-ink">For everyone in this wedding. Plus on the day, and if it&apos;s late.</span>
        {errors.reminderDays && <span className="text-[13px] font-bold text-amber-ink">{errors.reminderDays}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-kandyan-red px-6 font-extrabold text-white disabled:opacity-60">
          {pending ? "Saving…" : "Save details"}
        </button>
        {msg?.ok && (
          <span role="status" className="font-bold text-green-ink [animation:pop-in_320ms_var(--ease-out-soft)_both]">
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
