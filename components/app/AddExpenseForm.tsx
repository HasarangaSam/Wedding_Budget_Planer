"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addPayment } from "@/lib/actions/payments";
import { SHARED, type Payer } from "@/lib/budget";
import { addDays, localDate, toInputDate } from "@/lib/dates";
import { amountWarning, formatLKR, parseAmount, toLakhs } from "@/lib/money";
import { DEFAULT_LABEL, STATUS_OPTIONS, type AddStatus } from "@/lib/validation/payment";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { ProofPicker } from "@/components/app/ProofPicker";
import { Petals } from "@/components/ui/Petals";
import type { Uploaded } from "@/lib/upload-client";

type Props = {
  weddingId: string;
  categories: { id: string; name: string }[];
  payers: Payer[];
  defaultPayer: string;
  initialCategoryId?: string;
  /** Opened from a vendor page: the payment belongs to this vendor. */
  initialVendor?: { id: string; name: string };
  /** Wedding events (engagement, Poruwa, homecoming…) the payment can be tagged to. */
  events?: { id: string; title: string }[];
  initialEventId?: string;
  /** In the pop-up, "close" goes back to the page underneath. */
  inModal?: boolean;
};

/** Add an expense: amount, category, status, who's paying. Mobile first. */
export function AddExpenseForm({ weddingId, categories, payers, defaultPayer, initialCategoryId, initialVendor, events = [], initialEventId, inModal }: Props) {
  const router = useRouter();
  const today = toInputDate(localDate());
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategoryId ?? "");
  const [vendor, setVendor] = useState(initialVendor);
  const [eventId, setEventId] = useState(initialEventId ?? "");
  const [status, setStatus] = useState<AddStatus>("paid");
  const [paidOn, setPaidOn] = useState(today);
  const [dueOn, setDueOn] = useState(toInputDate(addDays(localDate(), 30)));
  const [payerKey, setPayerKey] = useState(defaultPayer);
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [proof, setProof] = useState<Uploaded[]>([]);
  const [proofKey, setProofKey] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const parsed = amount.trim() ? parseAmount(amount) : null;
  const cents = parsed ?? 0;
  const amountText = formatLKR(cents);
  const lakhs = toLakhs(cents);
  const statusLabel = STATUS_OPTIONS.find((s) => s.value === status)!.label.toLowerCase();

  function onAmount(value: string) {
    setAmount(value);
    if (errors.amountCents) setErrors((e) => ({ ...e, amountCents: undefined }));
  }

  function save() {
    setFormError(null);
    start(async () => {
      const res = await addPayment(weddingId, {
        categoryId,
        vendorId: vendor?.id,
        eventId: eventId || undefined,
        amountCents: cents,
        status,
        date: status === "due" ? dueOn : paidOn,
        label: label.trim() || undefined,
        payerKey,
        note: note.trim() || undefined,
        attachmentIds: proof.map((f) => f.id),
      });
      if (!res.ok) {
        setErrors(res.fields ?? {});
        setFormError(res.error);
        return;
      }
      setErrors({});
      setSaved(res.data.message);
    });
  }

  function again() {
    setSaved(null);
    setAmount("");
    setLabel("");
    setNote("");
    setShowNote(false);
    setProof([]);
    setProofKey((k) => k + 1);
  }

  const close = () => (inModal ? router.back() : router.push(`/w/${weddingId}`));
  const categoryName = categories.find((c) => c.id === categoryId)?.name ?? "";

  return (
    <section
      aria-labelledby="add-title"
      className="flex w-full max-w-[560px] flex-col gap-[18px] rounded-[32px] bg-white p-[22px] shadow-[0_24px_60px_rgba(43,26,18,0.22)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h1 id="add-title" className="font-display text-[26px] font-bold text-kandyan-red">
          Add an expense
        </h1>
        <button type="button" onClick={close} aria-label="Close" className="flex size-11 flex-none items-center justify-center rounded-full bg-ivory text-muted-ink">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {saved ? (
        <div role="status" className="flex flex-col items-center gap-3 rounded-[24px] bg-green-soft px-5 py-7 text-center [animation:pop-in_360ms_var(--ease-out-soft)_both]">
          <span className="relative flex size-16 items-center justify-center rounded-full bg-betel-green text-white [animation:mate-in_520ms_var(--ease-spring)_both]">
            <Petals />
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" pathLength={1} strokeDasharray={1} className="[--len:1] [animation:draw_420ms_var(--ease-out-soft)_220ms_both]" />
            </svg>
          </span>
          <b className="font-display text-2xl font-bold text-green-ink">Saved!</b>
          <span className="text-[15px] leading-normal">
            {amountText} added to <b>{vendor?.name ?? categoryName}</b> as <b>{statusLabel}</b>
            {proof.length ? ` with ${proof.length === 1 ? "1 file" : `${proof.length} files`}` : ""}.
          </span>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={again} className="min-h-12 rounded-full border-2 border-betel-green bg-white px-5 text-[15px] font-extrabold text-betel-green">
              Add another
            </button>
            {inModal ? (
              <button type="button" onClick={close} className="min-h-12 rounded-full bg-betel-green px-5 text-[15px] font-extrabold text-white">
                Done
              </button>
            ) : (
              <Link href={`/w/${weddingId}`} className="inline-flex min-h-12 items-center rounded-full bg-betel-green px-5 text-[15px] font-extrabold text-white">
                Back to home
              </Link>
            )}
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-[18px]"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className={`flex flex-col gap-1 rounded-[24px] px-[18px] py-4 ${errors.amountCents ? "bg-amber-soft" : "bg-ivory"}`}>
            <span className="text-[13px] font-bold text-muted-ink">Amount</span>
            <span className="flex items-baseline gap-2">
              <span className="font-display text-[28px] font-bold text-muted-ink num">Rs.</span>
              <input
                value={amount}
                onChange={(e) => onAmount(e.target.value)}
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                data-autofocus
                placeholder="0"
                aria-invalid={Boolean(errors.amountCents)}
                className="min-h-14 w-full min-w-0 rounded-2xl border-2 border-gold-line bg-white px-3 font-display text-[34px] font-bold outline-none placeholder:text-muted-ink/50 focus:border-antique-gold num"
              />
            </span>
            <span aria-live="polite" className={`min-h-5 text-[13px] font-bold ${errors.amountCents || (amount.trim() && parsed === null) ? "text-amber-ink" : "text-gold-ink"}`}>
              {errors.amountCents ??
                (!amount.trim()
                  ? "Tip: type 50k or 3.5L"
                  : parsed === null
                    ? "Type a number, like 150000 or 1.5L"
                    : (amountWarning(parsed) ?? `= ${amountText}${lakhs ? ` · ${lakhs}` : ""}`))}
            </span>
          </label>

          {vendor && (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-ivory px-3.5 py-2">
              <span className="text-sm">
                For <b>{vendor.name}</b> · {categoryName}
              </span>
              <button
                type="button"
                onClick={() => setVendor(undefined)}
                className="inline-flex min-h-11 items-center text-sm font-bold text-kandyan-red underline"
              >
                Not this vendor
              </button>
            </div>
          )}

          <div className={vendor ? "hidden" : "flex flex-col gap-2"}>
            <span className="text-[13px] font-extrabold text-muted-ink">Category</span>
            <ChipRow label="Category">
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  size="sm"
                  pressed={c.id === categoryId}
                  onClick={() => {
                    setCategoryId(c.id);
                    setErrors((e) => ({ ...e, categoryId: undefined }));
                  }}
                >
                  {c.name}
                </Chip>
              ))}
            </ChipRow>
            {errors.categoryId && <span className="text-sm font-bold text-amber-ink">{errors.categoryId}</span>}
          </div>

          {events.length > 1 && (
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-extrabold text-muted-ink">For which event? (optional)</span>
              <ChipRow label="Event" scroll>
                {events.map((e) => (
                  <Chip key={e.id} size="sm" tone="green" pressed={e.id === eventId} onClick={() => setEventId(e.id === eventId ? "" : e.id)}>
                    {e.title}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-extrabold text-muted-ink">Status</span>
            <div role="group" aria-label="Status" className="grid grid-cols-3 gap-1.5 rounded-[18px] bg-ivory p-1.5">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={s.value === status}
                  onClick={() => setStatus(s.value)}
                  className={`min-h-11 rounded-[14px] px-1 text-sm font-extrabold ${s.value === status ? "bg-kandyan-red text-white" : "text-ink"}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <label className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ivory px-3.5 py-2.5 text-sm font-bold">
              {status === "due" ? "Due date" : "Paid on"}
              <input
                type="date"
                value={status === "due" ? dueOn : paidOn}
                max={status === "due" ? undefined : today}
                min={status === "due" ? today : undefined}
                onChange={(e) => (status === "due" ? setDueOn(e.target.value) : setPaidOn(e.target.value))}
                aria-invalid={Boolean(errors.date)}
                className="min-h-11 rounded-[10px] bg-white px-2.5 text-sm font-semibold text-ink"
              />
            </label>
            {errors.date ? (
              <span className="text-sm font-bold text-amber-ink">{errors.date}</span>
            ) : (
              status === "due" && <span className="text-[13px] text-muted-ink">We&apos;ll email you 7 days and 1 day before.</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-extrabold text-muted-ink">Who&apos;s paying?</span>
            <ChipRow label="Who's paying">
              {payers.map((p) => (
                <Chip key={p.key} size="sm" pressed={payerKey === p.key} onClick={() => setPayerKey(p.key)}>
                  {p.label}
                </Chip>
              ))}
              {payers.length > 1 && (
                <Chip size="sm" pressed={payerKey === SHARED} onClick={() => setPayerKey(SHARED)}>
                  Shared
                </Chip>
              )}
            </ChipRow>
            {payerKey === SHARED && <span className="text-[13px] text-muted-ink">Split equally between {payers.length} families.</span>}
            {errors.payerKey && <span className="text-sm font-bold text-amber-ink">{errors.payerKey}</span>}
          </div>

          {status !== "due" && <ProofPicker key={proofKey} weddingId={weddingId} onChange={setProof} />}

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-extrabold text-muted-ink">What for? (optional)</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              placeholder={DEFAULT_LABEL[status]}
              className="min-h-12 rounded-2xl border-2 border-gold-line bg-white px-4 outline-none focus:border-antique-gold"
            />
          </label>

          {showNote ? (
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-extrabold text-muted-ink">Note</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                rows={3}
                autoFocus
                placeholder="Bank ref, who you spoke to…"
                className="rounded-2xl border-2 border-gold-line bg-white px-4 py-3 outline-none focus:border-antique-gold"
              />
            </label>
          ) : (
            <button type="button" onClick={() => setShowNote(true)} className="inline-flex min-h-11 items-center self-start text-[15px] font-bold text-kandyan-red underline">
              Add a note
            </button>
          )}

          {formError && (
            <p role="alert" className="rounded-2xl bg-amber-soft px-4 py-3 text-sm font-bold text-amber-ink">
              {formError}
            </p>
          )}

          <button type="submit" disabled={pending} className="min-h-14 rounded-full bg-kandyan-red text-[17px] font-extrabold text-white disabled:opacity-60">
            {pending ? "Saving…" : "Save expense"}
          </button>
        </form>
      )}
    </section>
  );
}
