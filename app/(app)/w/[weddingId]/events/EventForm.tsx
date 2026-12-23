"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, FormAlert } from "@/components/auth/fields";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { addEvent, deleteEvent, updateEvent } from "@/lib/actions/events";
import { EVENT_KIND_OPTIONS, type EventKind } from "@/lib/validation/event";

type Initial = { kind: EventKind; title: string; date: string; startTime: string; venueName: string; city: string; guests: string };

/** Add or edit an event. The wedding day keeps its kind and can't be deleted. */
export function EventForm({ weddingId, eventId, initial, defaultDate }: { weddingId: string; eventId?: string; initial?: Initial; defaultDate: string }) {
  const router = useRouter();
  const [f, setF] = useState<Initial>(initial ?? { kind: "engagement", title: "Engagement", date: defaultDate, startTime: "", venueName: "", city: "", guests: "" });
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  const isWedding = f.kind === "wedding";
  const set = (patch: Partial<Initial>) => {
    setF((x) => ({ ...x, ...patch }));
    setSaved(null);
  };
  const labelOf = (k: string) => EVENT_KIND_OPTIONS.find((o) => o.value === k)?.label ?? "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    start(async () => {
      const input = { ...f, guests: f.guests.trim() || undefined };
      if (eventId) {
        const res = await updateEvent(weddingId, eventId, input);
        if (!res.ok) return void (setErrors(res.fields ?? {}), setFormError(res.error));
        setErrors({});
        setSaved(res.data.message);
        router.refresh();
      } else {
        const res = await addEvent(weddingId, input);
        if (!res.ok) return void (setErrors(res.fields ?? {}), setFormError(res.error));
        router.push(`/w/${weddingId}/events/${res.data.id}`);
      }
    });
  }

  function remove() {
    if (!eventId) return;
    start(async () => {
      const res = await deleteEvent(weddingId, eventId);
      if (!res.ok) return setFormError(res.error);
      router.push(`/w/${weddingId}/events`);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {formError && <FormAlert>{formError}</FormAlert>}
      {!isWedding && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-extrabold text-muted-ink">What kind of event?</span>
          <ChipRow label="Kind of event">
            {EVENT_KIND_OPTIONS.map((o) => (
              <Chip
                key={o.value}
                size="sm"
                pressed={f.kind === o.value}
                // Keep a custom name; swap the name only when it was the old kind's label.
                onClick={() => set({ kind: o.value, title: !f.title || f.title === labelOf(f.kind) ? (o.value === "other" ? "" : o.label) : f.title })}
              >
                {o.label}
              </Chip>
            ))}
          </ChipRow>
        </div>
      )}
      <Field label="Name" value={f.title} onChange={(e) => set({ title: e.target.value })} maxLength={60} placeholder="e.g. Homecoming" error={errors.title} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} error={errors.date} />
        <Field label={isWedding ? "Poruwa time" : "Time (optional)"} type="time" value={f.startTime} onChange={(e) => set({ startTime: e.target.value })} error={errors.startTime} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Venue (optional)" value={f.venueName} onChange={(e) => set({ venueName: e.target.value })} maxLength={80} placeholder="e.g. Lotus Grand Hotel" error={errors.venueName} />
        <Field label="Town (optional)" value={f.city} onChange={(e) => set({ city: e.target.value })} maxLength={40} placeholder="e.g. Kandy" error={errors.city} />
      </div>
      <Field label="Guests (optional)" inputMode="numeric" value={f.guests} onChange={(e) => set({ guests: e.target.value.replace(/[^\d]/g, "") })} placeholder="e.g. 150" error={errors.guests} />
      {isWedding && <p className="text-[13px] font-bold text-gold-ink">This is your wedding day: changing the date also moves your countdown.</p>}
      {saved && (
        <p role="status" className="rounded-2xl bg-green-soft px-4 py-3 text-[15px] font-bold text-green-ink [animation:pop-in_320ms_var(--ease-out-soft)_both]">
          {saved}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="min-h-12 flex-[1_1_160px] rounded-full bg-kandyan-red px-6 font-extrabold text-white disabled:opacity-60">
          {pending ? "Saving…" : eventId ? "Save changes" : "Add event"}
        </button>
        {eventId && !isWedding && (
          sure ? (
            <span className="flex flex-[1_1_100%] flex-wrap items-center gap-2 rounded-2xl bg-amber-soft p-3 text-sm text-amber-ink">
              <span className="flex-[1_1_200px] font-bold">Remove this event? Its payments stay, just without the tag.</span>
              <button type="button" disabled={pending} onClick={remove} className="min-h-11 rounded-full bg-amber-ink px-4 font-bold text-white">
                Yes, remove
              </button>
              <button type="button" onClick={() => setSure(false)} className="min-h-11 rounded-full border-2 border-amber-line bg-white px-4 font-bold">
                Keep it
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setSure(true)} className="min-h-12 rounded-full px-4 font-bold text-muted-ink underline">
              Remove event
            </button>
          )
        )}
      </div>
    </form>
  );
}
