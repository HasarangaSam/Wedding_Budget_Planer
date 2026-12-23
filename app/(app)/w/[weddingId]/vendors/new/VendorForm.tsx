"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addVendor } from "@/lib/actions/vendors";
import { SHARED, type Payer } from "@/lib/budget";
import { localDate, toInputDate } from "@/lib/dates";
import { formatLKR, parseAmount } from "@/lib/money";
import { SCHEDULE_PRESETS, buildSchedule, scheduleProblem, type SchedulePreset } from "@/lib/schedule";
import { Field, FormAlert } from "@/components/auth/fields";
import { AmountField } from "@/components/money/AmountField";
import { Chip, ChipRow } from "@/components/ui/Chip";

type Row = { label: string; amount: string; date: string; paid: boolean };

const amountText = (cents: number) => formatLKR(cents).replace("Rs. ", "");
const rowCents = (r: Row) => (r.amount.trim() ? parseAmount(r.amount) : null);

export function VendorForm(props: {
  weddingId: string;
  weddingDate: string; // YYYY-MM-DD
  categories: { id: string; name: string }[];
  payers: Payer[];
  defaultPayer: string;
  initialCategoryId?: string;
}) {
  const router = useRouter();
  const today = toInputDate(localDate());
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(props.initialCategoryId ?? "");
  const [packageName, setPackageName] = useState("");
  const [contract, setContract] = useState("");
  const [status, setStatus] = useState<"booked" | "considering">("booked");
  const [payerKey, setPayerKey] = useState(props.defaultPayer);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [preset, setPreset] = useState<SchedulePreset | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const contractCents = contract.trim() ? parseAmount(contract) : 0;

  function applyPreset(p: SchedulePreset, cents = contractCents) {
    setPreset(p);
    if (!cents) return setRows([]);
    const built = buildSchedule({
      contractCents: cents,
      preset: p,
      today: localDate(),
      weddingDate: new Date(`${props.weddingDate}T00:00:00Z`),
    });
    setRows(built.map((r) => ({ label: r.label, amount: amountText(r.amountCents), date: toInputDate(r.date), paid: false })));
  }

  function onContract(value: string) {
    setContract(value);
    const cents = value.trim() ? parseAmount(value) : 0;
    if (preset && cents) applyPreset(preset, cents);
  }

  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const showSchedule = status === "booked";
  const problem = showSchedule && rows.length ? scheduleProblem(rows.map((r) => ({ amountCents: rowCents(r) })), contractCents ?? 0) : null;
  const total = rows.reduce((s, r) => s + (rowCents(r) ?? 0), 0);

  function save() {
    setFormError(null);
    if (contractCents === null) {
      setErrors({ contractCents: "Type an amount, like 500000 or 5L." });
      return;
    }
    start(async () => {
      const res = await addVendor(props.weddingId, {
        name,
        categoryId,
        packageName: packageName.trim() || undefined,
        contractCents,
        status,
        payerKey,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        notes: notes.trim() || undefined,
        schedule: showSchedule ? rows.map((r) => ({ label: r.label, amountCents: rowCents(r) ?? 0, date: r.date, paid: r.paid })) : [],
      });
      if (!res.ok) {
        setErrors(res.fields ?? {});
        setFormError(res.error);
        return;
      }
      router.push(`/w/${props.weddingId}/vendors/${res.data.id}`);
    });
  }

  const card = "flex flex-col gap-4 rounded-card border border-gold-line bg-white p-5 shadow-gold sm:p-6";
  const small = "text-[13px] font-extrabold text-muted-ink";
  const input = "min-h-11 w-full min-w-0 rounded-xl border-2 border-gold-line bg-white px-3 outline-none focus:border-antique-gold";

  return (
    <form
      className="flex max-w-[720px] flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <section className={card} aria-label="Vendor">
        <Field label="Vendor name" placeholder="e.g. Shiran Photography" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={80} autoFocus />
        <div className="flex flex-col gap-2">
          <span className={small}>Category</span>
          <ChipRow label="Category">
            {props.categories.map((c) => (
              <Chip key={c.id} size="sm" pressed={c.id === categoryId} onClick={() => setCategoryId(c.id)}>
                {c.name}
              </Chip>
            ))}
          </ChipRow>
          {errors.categoryId && <span className="text-sm font-bold text-amber-ink">{errors.categoryId}</span>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Package (optional)" placeholder="e.g. Gold package" value={packageName} onChange={(e) => setPackageName(e.target.value)} maxLength={80} />
          <AmountField label="Contract total (optional)" value={contract} onChange={onContract} error={errors.contractCents} allowZero />
        </div>
        <div className="flex flex-col gap-2">
          <span className={small}>Status</span>
          <ChipRow label="Status">
            <Chip size="sm" pressed={status === "booked"} onClick={() => setStatus("booked")}>
              Booked
            </Chip>
            <Chip size="sm" pressed={status === "considering"} onClick={() => setStatus("considering")}>
              Still considering
            </Chip>
          </ChipRow>
        </div>
        <div className="flex flex-col gap-2">
          <span className={small}>Who&apos;s paying?</span>
          <ChipRow label="Who's paying">
            {props.payers.map((p) => (
              <Chip key={p.key} size="sm" pressed={payerKey === p.key} onClick={() => setPayerKey(p.key)}>
                {p.label}
              </Chip>
            ))}
            {props.payers.length > 1 && (
              <Chip size="sm" pressed={payerKey === SHARED} onClick={() => setPayerKey(SHARED)}>
                Shared
              </Chip>
            )}
          </ChipRow>
        </div>
      </section>

      {showSchedule && (
        <section className={card} aria-label="Payment plan">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-[22px] font-bold">Payment plan</h2>
            <span className="text-[13px] text-muted-ink">
              {contractCents ? "Pick a plan, then change any amount or date. We email you 7 days and 1 day before each one." : "Add the contract total to plan the advance and balance."}
            </span>
          </div>
          {Boolean(contractCents) && (
            <ChipRow label="Payment plan">
              {SCHEDULE_PRESETS.map((p) => (
                <Chip key={p.value} size="sm" pressed={preset === p.value} onClick={() => applyPreset(p.value)}>
                  {p.label}
                </Chip>
              ))}
            </ChipRow>
          )}
          {rows.length > 0 && (
            <ol className="flex flex-col gap-3">
              {rows.map((r, i) => (
                <li key={i} className="flex flex-col gap-2.5 rounded-[20px] bg-ivory p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 flex-none items-center justify-center rounded-full bg-white text-sm font-extrabold text-kandyan-red">{i + 1}</span>
                    <input aria-label={`Payment ${i + 1} name`} value={r.label} onChange={(e) => setRow(i, { label: e.target.value })} maxLength={80} className={`${input} font-bold`} />
                    <button
                      type="button"
                      aria-label={`Remove payment ${i + 1}`}
                      onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                      className="flex size-11 flex-none items-center justify-center rounded-full text-muted-ink hover:bg-white"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-muted-ink">Amount (Rs.)</span>
                      <input
                        inputMode="decimal"
                        value={r.amount}
                        onChange={(e) => setRow(i, { amount: e.target.value })}
                        aria-invalid={Boolean(r.amount.trim()) && rowCents(r) === null}
                        className={`${input} font-display text-lg font-bold num`}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-muted-ink">{r.paid ? "Paid on" : "Due on"}</span>
                      <input type="date" value={r.date} max={r.paid ? today : undefined} onChange={(e) => setRow(i, { date: e.target.value })} className={input} />
                    </label>
                  </div>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-bold">
                    <input type="checkbox" checked={r.paid} onChange={(e) => setRow(i, { paid: e.target.checked, date: e.target.checked && r.date > today ? today : r.date })} className="size-5 accent-betel-green" />
                    Already paid
                  </label>
                </li>
              ))}
            </ol>
          )}
          {(rows.length > 0 || Boolean(contractCents)) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setRows((rs) => [...rs, { label: `Payment ${rs.length + 1}`, amount: "", date: today, paid: false }])}
                disabled={rows.length >= 8}
                className="inline-flex min-h-11 items-center font-bold text-kandyan-red underline disabled:opacity-50"
              >
                + Add a payment
              </button>
              {rows.length > 0 && (
                <span className={`text-sm font-bold num ${problem ? "text-amber-ink" : "text-green-ink"}`}>
                  {problem ?? `Adds up to ${formatLKR(total)}`}
                </span>
              )}
            </div>
          )}
          {errors.schedule && <span className="text-sm font-bold text-amber-ink">{errors.schedule}</span>}
        </section>
      )}

      <section className={card} aria-label="Contact and notes">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone or WhatsApp (optional)" type="tel" inputMode="tel" placeholder="077 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} />
          <Field label="Email (optional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} maxLength={120} />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-extrabold text-muted-ink">Notes (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="What's included, who you spoke to…"
            className="rounded-2xl border-2 border-gold-line bg-white px-4 py-3 outline-none focus:border-antique-gold"
          />
        </label>
      </section>

      {formError && <FormAlert>{formError}</FormAlert>}
      <button type="submit" disabled={pending} className="min-h-14 rounded-full bg-kandyan-red text-[17px] font-extrabold text-white disabled:opacity-60 sm:max-w-[320px]">
        {pending ? "Saving…" : "Save vendor"}
      </button>
    </form>
  );
}
