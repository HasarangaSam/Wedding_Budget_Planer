"use client";

import { useId, useState } from "react";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { BudgetRing } from "@/components/money/BudgetRing";
import { Petals } from "@/components/ui/Petals";
import {
  DEMO_WEDDING,
  EMAIL_KINDS,
  EVENTS,
  PAYERS,
  demoCategories,
  demoDate,
  demoEventTotals,
  demoMonthDay,
  demoOverPlan,
  demoPayerSplit,
  demoTotals,
  demoUpNext,
  demoVendors,
  demoWhen,
  missingProof,
  type DemoEventKey,
  type DemoPayer,
} from "@/lib/demo-wedding";
import { formatLKR, parseAmount, toLakhs } from "@/lib/money";
import { STYLE_OPTIONS } from "@/lib/validation/wedding";
import { Bell, Pill, Segmented, Tick, card, useDemo } from "./demo";

const PAYER_BG: Record<DemoPayer, string> = { bride: "bg-kandyan-red", groom: "bg-antique-gold", couple: "bg-charcoal" };

/* 1. Setup: a ready-made budget from a total and a wedding style */
const STYLES = STYLE_OPTIONS.filter((s) => s.value !== "custom");
const QUICK = ["25L", "40L", "60L", "1 crore"];

export function SetupScreen() {
  const { s, act } = useDemo();
  const id = useId();
  const cents = parseAmount(s.budgetRaw);
  const cats = demoCategories(s);
  const cushion = cats.find((c) => c.key === "buffer");
  const top = cats.filter((c) => c.key !== "buffer").sort((a, b) => b.plannedCents - a.plannedCents);
  const biggest = top[0]?.plannedCents || 1;
  const lakhs = cents ? toLakhs(cents) : "";

  return (
    <>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-amt`} className="text-[14px] font-bold">
          Total budget for all events
        </label>
        <div className={`flex items-baseline gap-1.5 rounded-2xl border-2 bg-white px-3 py-1 focus-within:border-antique-gold ${cents ? "border-gold-line-strong" : "border-amber-line"}`}>
          <span className="font-display text-[18px] font-bold text-muted-ink">Rs.</span>
          <input
            id={`${id}-amt`}
            value={s.budgetRaw}
            onChange={(e) => act({ type: "budget", raw: e.target.value })}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${id}-read`}
            className="min-w-0 flex-1 bg-transparent font-display !text-[30px] leading-tight font-bold outline-none"
          />
        </div>
        <p id={`${id}-read`} aria-live="polite" className={`text-[13px] font-bold ${cents ? "text-green-ink" : "text-amber-ink"}`}>
          {cents ? `= ${formatLKR(cents)}${lakhs ? ` · ${lakhs}` : ""}` : "Type it the way you say it: 40L, 25 lakhs or 3,500,000"}
        </p>
        <div role="group" aria-label="Quick amounts" className="flex flex-wrap gap-1.5">
          {QUICK.map((q) => (
            <Pill key={q} on={s.budgetRaw === q} onClick={() => act({ type: "budget", raw: q })}>
              {q}
            </Pill>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span id={`${id}-style`} className="text-[14px] font-bold">
          What kind of wedding?
        </span>
        <div role="radiogroup" aria-labelledby={`${id}-style`} className="flex flex-wrap gap-1.5">
          {STYLES.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={s.style === o.value}
              onClick={() => act({ type: "style", style: o.value })}
              className={`min-h-11 rounded-full border-2 px-3 text-[13px] font-bold transition-colors ${
                s.style === o.value ? "border-kandyan-red bg-kandyan-red text-white" : "border-gold-line-strong bg-white hover:border-antique-gold"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 rounded-[20px] bg-sandal/70 p-2.5">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <b className="font-display text-[19px]">Your ready-made budget</b>
          <span className="text-[11px] font-bold text-muted-ink">{STYLES.find((o) => o.value === s.style)?.hint}</span>
        </div>
        <ul className="flex flex-col gap-1">
          {top.slice(0, 5).map((c, i) => (
            <li key={c.key} className="flex items-center gap-2.5 rounded-2xl bg-white px-2.5 py-1.5">
              <CategoryIcon icon={c.icon} index={i} size={30} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] font-bold">{c.name}</span>
                  <span className="flex-none font-display text-[16px] font-bold">{formatLKR(c.plannedCents)}</span>
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-sandal">
                  <span
                    className="block h-full rounded-full bg-betel-green motion-safe:transition-[width] motion-safe:duration-500"
                    style={{ width: `${Math.max(4, (c.plannedCents / biggest) * 100)}%` }}
                  />
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="px-1 text-[12px] font-semibold text-muted-ink">
          + {top.length - 5} more, and {cushion ? formatLKR(cushion.plannedCents) : "5%"} kept as a safety cushion.
        </p>
      </div>
    </>
  );
}

/* 2. Vendors and their payment plans */
export function VendorsScreen() {
  const { s, act } = useDemo();
  const vendors = demoVendors(s);
  const [name, setName] = useState(vendors[0]?.name ?? "");
  const v = vendors.find((x) => x.name === name) ?? vendors[0];
  if (!v) return null;
  const pct = Math.round((v.paidCents / v.contractCents) * 100);
  const cat = demoCategories(s).find((c) => c.key === v.categoryKey);

  return (
    <>
      <div role="group" aria-label="Vendors" className="no-scrollbar -mx-3.5 flex gap-1.5 overflow-x-auto px-3.5">
        {vendors.map((x) => (
          <Pill key={x.name} on={x.name === v.name} onClick={() => setName(x.name)}>
            {x.name}
          </Pill>
        ))}
      </div>
      <div className={`${card} flex flex-col gap-2.5`} key={v.name} style={{ animation: "fade-in 240ms ease both" }}>
        <div className="flex items-center gap-2.5">
          <CategoryIcon icon={cat?.icon ?? "tag"} index={1} size={38} />
          <span className="flex min-w-0 flex-1 flex-col">
            <b className="truncate text-[16px]">{v.name}</b>
            <span className="text-[12px] text-muted-ink">{cat?.name}</span>
          </span>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${pct >= 100 ? "bg-green-soft text-green-ink" : "bg-gold-soft text-gold-ink"}`}>
            {pct >= 100 ? "Fully paid" : "Booked"}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-[24px] font-bold">{formatLKR(v.paidCents)}</span>
          <span className="text-[12px] text-muted-ink">paid of {formatLKR(v.contractCents)}</span>
        </div>
        <span className="h-2 overflow-hidden rounded-full bg-sandal">
          <span className="block h-full rounded-full bg-betel-green motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${pct}%` }} />
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <b className="px-1 text-[14px]">Payment schedule</b>
        <ul className="flex flex-col gap-1.5">
          {v.schedule.map((p) => (
            <li key={p.id} className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${p.paid ? "border-green-soft bg-green-soft/50" : "border-gold-line bg-white"}`}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[13px] font-bold">
                  {p.label} · {formatLKR(p.amountCents)}
                </span>
                <span className={`text-[12px] ${p.paid ? "text-green-ink" : "text-muted-ink"}`}>{p.paid ? `Paid ${p.day === 0 ? "today" : demoDate(p.day)}` : `Due ${demoDate(p.day)} · ${demoWhen(p.day).toLowerCase()}`}</span>
              </span>
              {p.paid ? (
                <Tick className="flex-none text-betel-green" />
              ) : (
                <button
                  type="button"
                  onClick={() => act({ type: "markPaid", id: p.id })}
                  aria-label={`Mark paid: ${p.label} for ${v.name}`}
                  className="min-h-11 flex-none rounded-full border-2 border-kandyan-red px-3 text-[12px] font-bold text-kandyan-red"
                >
                  Mark paid
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
      <p className="flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-2 text-[12px] font-bold text-gold-ink">
        <Bell /> Email reminders on · 7 days &amp; 1 day before
      </p>
    </>
  );
}

/* 3. Add an expense */
const ADD_CATS = [
  { key: "music", label: "Music & drummers" },
  { key: "decor", label: "Décor & Poruwa" },
  { key: "bride", label: "Bride's dressing" },
  { key: "invitations", label: "Invitations" },
  { key: "transport", label: "Transport" },
];

export function AddScreen() {
  const { act } = useDemo();
  const id = useId();
  const [raw, setRaw] = useState("50k");
  const [cat, setCat] = useState("music");
  const [payer, setPayer] = useState<DemoPayer>("groom");
  const [event, setEvent] = useState<DemoEventKey>("wedding");
  const [paid, setPaid] = useState<"paid" | "later">("paid");
  const [saved, setSaved] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const cents = parseAmount(raw);

  if (saved) {
    return (
      <div className="relative flex flex-col items-center gap-3 rounded-[22px] bg-green-soft px-4 py-8 text-center" style={{ animation: "pop-in 380ms var(--ease-spring) both" }}>
        <Petals count={14} spread={90} />
        <span className="flex size-12 items-center justify-center rounded-full bg-betel-green text-white">
          <Tick className="size-6" />
        </span>
        <b className="font-display text-[24px] text-green-ink">Saved!</b>
        <span role="status" className="text-[14px] text-green-ink">
          {saved}
        </span>
        <span className="text-[12px] text-green-ink">It&apos;s already on Home, in Payments and in the split.</span>
        <button type="button" onClick={() => setSaved(null)} className="min-h-11 rounded-full bg-white px-5 text-[14px] font-bold text-kandyan-red">
          Add another
        </button>
      </div>
    );
  }

  return (
    <>
      <b className="font-display text-[22px]">Add an expense</b>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-amt`} className="text-[13px] font-bold">
          How much?
        </label>
        <div className={`flex items-baseline gap-1.5 rounded-2xl border-2 bg-white px-3 py-1 focus-within:border-antique-gold ${!cents && tried ? "border-amber-line" : "border-gold-line-strong"}`}>
          <span className="font-display text-[18px] font-bold text-muted-ink">Rs.</span>
          <input
            id={`${id}-amt`}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="0"
            autoComplete="off"
            aria-describedby={`${id}-read`}
            className="min-w-0 flex-1 bg-transparent font-display !text-[30px] leading-tight font-bold outline-none"
          />
        </div>
        <span id={`${id}-read`} aria-live="polite" className={`text-[12px] font-bold ${cents ? "text-green-ink" : tried ? "text-amber-ink" : "text-muted-ink"}`}>
          {cents ? `= ${formatLKR(cents)}` : tried ? "Type a number, like 150000 or 1.5L" : "Tip: type 50k or 3.5L"}
        </span>
      </div>
      <div role="group" aria-label="Category" className="flex flex-wrap gap-1.5">
        {ADD_CATS.map((c) => (
          <Pill key={c.key} on={cat === c.key} onClick={() => setCat(c.key)}>
            {c.label}
          </Pill>
        ))}
      </div>
      <div role="group" aria-label="Who's paying" className="flex flex-wrap gap-1.5">
        {PAYERS.map((p) => (
          <Pill key={p.key} on={payer === p.key} onClick={() => setPayer(p.key)}>
            {p.label}
          </Pill>
        ))}
      </div>
      <div role="group" aria-label="For which event" className="flex flex-wrap gap-1.5">
        {EVENTS.map((e) => (
          <Pill key={e.key} on={event === e.key} onClick={() => setEvent(e.key)}>
            {e.label}
          </Pill>
        ))}
      </div>
      <Segmented
        label="Status"
        value={paid}
        onChange={setPaid}
        options={[
          { value: "paid", label: "Paid" },
          { value: "later", label: "Due later" },
        ]}
      />
      {paid === "later" && <span className="text-[12px] font-bold text-gold-ink">We&apos;ll email you 7 days and 1 day before.</span>}
      <button
        type="button"
        onClick={() => {
          setTried(true);
          if (!cents) return;
          const title = ADD_CATS.find((c) => c.key === cat)!.label;
          act({ type: "add", amountCents: cents, categoryKey: cat, title, payer, event, paid: paid === "paid" });
          setSaved(`${formatLKR(cents)} for ${title}${paid === "later" ? ", due later" : ""}`);
          setRaw("");
          setTried(false);
        }}
        className="min-h-12 rounded-full bg-kandyan-red text-[15px] font-extrabold text-white transition-transform active:scale-[0.98]"
      >
        Save expense
      </button>
    </>
  );
}

/* 4. Reminder emails, and what each person gets */
export function RemindScreen() {
  const { s, act } = useDemo();
  const [tab, setTab] = useState<"inbox" | "settings">("inbox");
  const [phase, setPhase] = useState<{ step: "email" } | { step: "confirm" | "done"; id: string } | { step: "snoozed"; id: string }>({ step: "email" });
  const next = demoUpNext(s, 1)[0];
  const target = phase.step === "email" ? next : s.payments.find((p) => p.id === phase.id);

  return (
    <>
      <Segmented
        label="Show"
        value={tab}
        onChange={setTab}
        options={[
          { value: "inbox", label: "Your inbox" },
          { value: "settings", label: "Emails you get" },
        ]}
      />
      {tab === "settings" ? (
        <ul className="flex flex-col gap-1.5" key="settings" style={{ animation: "fade-in 220ms ease both" }}>
          {EMAIL_KINDS.map((k) => (
            <li key={k.key}>
              <button
                type="button"
                role="switch"
                aria-checked={s.emails[k.key]}
                onClick={() => act({ type: "email", kind: k.key })}
                className="flex min-h-11 w-full items-center gap-3 rounded-2xl border border-gold-line bg-white px-3 py-2 text-left"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[13px] font-bold">{k.label}</span>
                  <span className="text-[11px] text-muted-ink">{k.hint}</span>
                </span>
                <span aria-hidden="true" className={`relative h-6 w-10 flex-none rounded-full transition-colors ${s.emails[k.key] ? "bg-betel-green" : "bg-gold-line-strong"}`}>
                  <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${s.emails[k.key] ? "left-[18px]" : "left-0.5"}`} />
                </span>
              </button>
            </li>
          ))}
          <li className="px-1 text-[11px] text-muted-ink">Your partner and parents pick their own. At most one email a day, never at night.</li>
        </ul>
      ) : !s.emails.payments ? (
        <div className={`${card} text-center text-[13px] text-muted-ink`}>Payment reminders are off. Turn them on in &ldquo;Emails you get&rdquo;.</div>
      ) : !target ? (
        <div className={`${card} text-center text-[13px] text-muted-ink`}>Nothing left to pay. Enjoy the wedding!</div>
      ) : phase.step === "confirm" ? (
        <div className={`${card} flex flex-col gap-3`} style={{ animation: "fade-in 220ms ease both" }}>
          <span className="text-[12px] font-bold text-muted-ink">mangalamate.lk · opened from the email</span>
          <b className="font-display text-[21px] leading-tight">
            Mark {formatLKR(target.amountCents)} to {target.title} as paid?
          </b>
          <span className="text-[13px] text-muted-ink">Nothing changes until you confirm, so a forwarded email can&apos;t mark anything.</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                act({ type: "markPaid", id: target.id });
                setPhase({ step: "done", id: target.id });
              }}
              className="min-h-11 flex-1 rounded-full bg-kandyan-red text-[13px] font-bold text-white"
            >
              Yes, mark as paid
            </button>
            <button type="button" onClick={() => setPhase({ step: "email" })} className="min-h-11 rounded-full px-3 text-[13px] font-bold text-kandyan-red">
              Not now
            </button>
          </div>
        </div>
      ) : phase.step === "done" || phase.step === "snoozed" ? (
        <div
          className={`relative flex flex-col items-center gap-2 rounded-[20px] px-4 py-6 text-center ${phase.step === "done" ? "bg-green-soft text-green-ink" : "bg-gold-soft text-gold-ink"}`}
          style={{ animation: "pop-in 360ms var(--ease-spring) both" }}
        >
          {phase.step === "done" && <Petals count={12} spread={80} />}
          <b role="status" className="text-[15px]">
            {phase.step === "done" ? `Paid. ${target.title} is updated everywhere.` : `Snoozed. We'll remind you again in 3 days.`}
          </b>
          <button type="button" onClick={() => setPhase({ step: "email" })} className="min-h-11 rounded-full bg-white px-4 text-[13px] font-bold text-kandyan-red">
            {phase.step === "done" && next ? "See the next reminder" : "Back to the email"}
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-gold-line bg-white" key={target.id} style={{ animation: "fade-in 240ms ease both" }}>
          <div className="flex items-center gap-2 border-b border-gold-line bg-ivory px-3 py-2 text-[12px]">
            <span className="flex size-7 items-center justify-center rounded-full bg-kandyan-red text-white">
              <Bell className="size-3.5" />
            </span>
            <span className="flex flex-col leading-tight">
              <b>MangalaMate</b>
              <span className="text-muted-ink">to Nimali and Kasun · 7:30 AM</span>
            </span>
          </div>
          <div className="flex flex-col gap-2 p-3">
            <b className="text-[15px] leading-snug">
              {formatLKR(target.amountCents)} to {target.title} is due {demoWhen(target.day).toLowerCase()}
            </b>
            <span className="text-[13px] text-muted-ink">
              Hi Nimali! The {target.label.toLowerCase()} is due on {demoDate(target.day)}.
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPhase({ step: "confirm", id: target.id })} className="min-h-11 flex-1 rounded-full bg-kandyan-red text-[13px] font-bold text-white">
                Mark as paid
              </button>
              <button
                type="button"
                onClick={() => {
                  act({ type: "snooze", id: target.id });
                  setPhase({ step: "snoozed", id: target.id });
                }}
                className="min-h-11 flex-1 rounded-full border-2 border-kandyan-red text-[13px] font-bold text-kandyan-red"
              >
                Snooze 3 days
              </button>
            </div>
          </div>
        </div>
      )}
      {tab === "inbox" && (
        <ul className="flex flex-col gap-1 text-[12px] text-muted-ink">
          <li className="rounded-xl bg-white/70 px-3 py-2">
            <b className="text-ink">Sunday: your week ahead.</b> 1 payment due, Rs. 25,000 paid.
          </li>
          <li className="rounded-xl bg-white/70 px-3 py-2">
            <b className="text-ink">Photography is over plan.</b> Move it from your cushion?
          </li>
        </ul>
      )}
    </>
  );
}

/* 5. Receipts and bank-transfer proof */
type Filter = "all" | "receipt" | "bank" | "unlinked";

export function ReceiptsScreen() {
  const { s, act } = useDemo();
  const [filter, setFilter] = useState<Filter>("all");
  const [choosing, setChoosing] = useState(false);
  const missing = missingProof(s);
  const byId = new Map(s.payments.map((p) => [p.id, p]));
  const files = s.files.filter((f) => (filter === "all" ? true : filter === "unlinked" ? !f.paymentId : f.kind === filter));

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <b className="font-display text-[22px]">Receipts &amp; proof</b>
        <button type="button" onClick={() => setChoosing((c) => !c)} aria-expanded={choosing} className="min-h-11 rounded-full bg-kandyan-red px-4 text-[13px] font-bold text-white">
          Add proof
        </button>
      </div>
      {choosing && (
        <div className="grid grid-cols-2 gap-2" style={{ animation: "fade-in 200ms ease both" }}>
          {(
            [
              ["receipt", "Take a photo"],
              ["bank", "Screenshot or PDF"],
            ] as const
          ).map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              onClick={() => {
                act({ type: "proof", kind });
                setChoosing(false);
                setFilter("all");
              }}
              className="min-h-12 rounded-2xl border-2 border-gold-line-strong bg-white px-2 text-[13px] font-bold"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {missing.length > 0 && (
        <p className="rounded-2xl bg-amber-soft px-3 py-2 text-[12px] text-amber-ink">
          <b>{missing.length === 1 ? "1 payment has" : `${missing.length} payments have`} no proof yet.</b> Next: {missing[0].title}, {formatLKR(missing[0].amountCents)}.
        </p>
      )}
      <div role="group" aria-label="Filter files" className="no-scrollbar -mx-3.5 flex gap-1.5 overflow-x-auto px-3.5">
        {(
          [
            ["all", "All"],
            ["receipt", "Receipts"],
            ["bank", "Bank transfers"],
            ["unlinked", "Not linked"],
          ] as const
        ).map(([k, label]) => (
          <Pill key={k} on={filter === k} onClick={() => setFilter(k)}>
            {label}
          </Pill>
        ))}
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {files.map((f, i) => {
          const p = f.paymentId ? byId.get(f.paymentId) : undefined;
          return (
            <li key={f.id} className="flex flex-col gap-1" style={i === 0 && Number(f.id.slice(1)) >= 100 /* added just now */ ? { animation: "pop-in 420ms var(--ease-spring) both" } : undefined}>
              <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-gold-line bg-white p-1.5">
                {f.kind === "bank" ? (
                  <div className="flex h-full flex-col items-center justify-center gap-1 rounded-lg bg-green-soft/60 text-center">
                    <span className="flex size-6 items-center justify-center rounded-full bg-betel-green text-white">
                      <Tick className="size-3.5" />
                    </span>
                    <span className="text-[9px] leading-tight font-bold text-green-ink">Transfer successful</span>
                    <span className="text-[9px] font-bold">{p ? formatLKR(p.amountCents) : "Rs. 40,000"}</span>
                  </div>
                ) : (
                  <div className="flex h-full flex-col gap-1 rounded-lg bg-ivory p-1.5">
                    <span className="h-1.5 w-2/3 rounded bg-gold-line-strong" />
                    <span className="h-1 w-full rounded bg-gold-line" />
                    <span className="h-1 w-5/6 rounded bg-gold-line" />
                    <span className="h-1 w-full rounded bg-gold-line" />
                    <span className="mt-auto text-right text-[9px] font-bold">{p ? formatLKR(p.amountCents) : ""}</span>
                  </div>
                )}
              </div>
              <span className={`truncate text-[11px] font-bold ${p ? "" : "text-amber-ink"}`}>{p ? p.title : "Not linked yet"}</span>
            </li>
          );
        })}
        {files.length === 0 && <li className="col-span-3 py-4 text-center text-[13px] text-muted-ink">No files of this kind yet.</li>}
      </ul>
      <p className="flex items-center gap-1.5 text-[12px] text-muted-ink">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        Private: only people in your wedding can open these.
      </p>
    </>
  );
}

/* 6. Home: the whole wedding at a glance */
export function HomeScreen({ compact = false }: { compact?: boolean }) {
  const { s, act } = useDemo();
  const totals = demoTotals(s);
  const over = demoOverPlan(s);
  const next = demoUpNext(s, compact ? 2 : 3);
  const cushion = demoCategories(s).find((c) => c.key === "buffer");
  const [moved, setMoved] = useState<string | null>(null);

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <b className="font-display text-[22px] leading-tight">Ayubowan, {DEMO_WEDDING.names}!</b>
        <span className="flex w-fit items-center gap-1.5 rounded-full bg-kandyan-red px-3 py-1.5 text-[12px] font-bold text-white">
          ♡ {DEMO_WEDDING.daysToGo} days to go · {DEMO_WEDDING.date}
        </span>
      </div>
      <div className={`${card} flex items-center gap-3`}>
        <BudgetRing pct={totals.pctPaid} size={104} />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-col">
            <span className="text-[11px] font-bold text-betel-green">Paid</span>
            <span className="font-display text-[21px] leading-tight font-bold">{formatLKR(totals.paidCents)}</span>
          </span>
          <span className="flex flex-col">
            <span className="text-[11px] font-bold text-muted-ink">Left to pay</span>
            <span className="font-display text-[17px] leading-tight font-bold">{formatLKR(Math.max(0, totals.leftCents))}</span>
          </span>
          <span className="text-[11px] text-muted-ink">of {toLakhs(s.totalCents) || formatLKR(s.totalCents)}</span>
        </div>
      </div>
      {moved && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-green-soft px-3 py-2.5 text-[12px] font-bold text-green-ink" style={{ animation: "pop-in 320ms var(--ease-spring) both" }}>
          <Tick className="flex-none" /> {moved} Cushion left: {formatLKR(cushion?.plannedCents ?? 0)}.
        </p>
      )}
      {over && (cushion?.plannedCents ?? 0) > 0 ? (
        <button
          type="button"
          onClick={() => {
            const amount = Math.min(over.overCents, cushion?.plannedCents ?? 0);
            act({ type: "moveFromCushion", categoryKey: over.key });
            setMoved(`Moved ${formatLKR(amount)} to ${over.name}.`);
          }}
          className="flex items-start gap-2 rounded-2xl bg-amber-soft px-3 py-2.5 text-left text-[12px] leading-snug text-amber-ink"
        >
          <span aria-hidden="true" className="mt-px flex size-5 flex-none items-center justify-center rounded-full border-2 border-current text-[11px] font-extrabold">
            !
          </span>
          <span>
            <b>
              {over.name} is {formatLKR(over.overCents)} over plan.
            </b>{" "}
            Tap to move it from your safety cushion.
          </span>
        </button>
      ) : over ? (
        <p className="rounded-2xl bg-amber-soft px-3 py-2.5 text-[12px] leading-snug text-amber-ink">
          <b>
            {over.name} is still {formatLKR(over.overCents)} over plan.
          </b>{" "}
          The cushion is used up, so raise the total or trim another category.
        </p>
      ) : null}
      <div className={`${card} flex flex-col gap-2`}>
        <b className="font-display text-[18px]">Up next</b>
        <ul className="flex flex-col gap-1.5">
          {next.map((p) => {
            const d = demoMonthDay(p.day);
            return (
              <li key={p.id} className="flex items-center gap-2.5">
                <span className="flex w-11 flex-none flex-col items-center rounded-xl bg-sandal py-1 leading-none">
                  <span className="text-[9px] font-extrabold text-kandyan-red">{d.mon}</span>
                  <span className="font-display text-[18px] font-bold">{d.day}</span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13px] font-bold">{p.title}</span>
                  <span className="truncate text-[11px] text-muted-ink">
                    {p.label} · {formatLKR(p.amountCents)}
                  </span>
                </span>
                {!compact && (
                  <button
                    type="button"
                    onClick={() => act({ type: "markPaid", id: p.id })}
                    aria-label={`Mark paid: ${p.label} for ${p.title}`}
                    className="min-h-11 flex-none rounded-full bg-kandyan-red px-3 text-[12px] font-bold whitespace-nowrap text-white"
                  >
                    Mark paid
                  </button>
                )}
              </li>
            );
          })}
          {next.length === 0 && <li className="text-[13px] text-muted-ink">Nothing left to pay.</li>}
        </ul>
      </div>
    </>
  );
}

/* 7. Events and both families */
export function FamiliesScreen() {
  const { s } = useDemo();
  const events = demoEventTotals(s);
  const split = demoPayerSplit(s);
  return (
    <>
      <b className="font-display text-[22px]">Your events</b>
      <ul className="flex flex-col gap-1.5">
        {events.map((e) => {
          const main = e.key === "wedding";
          return (
            <li key={e.key} className={`flex items-center justify-between gap-2 rounded-[18px] px-3.5 py-2.5 ${main ? "bg-kandyan-red text-white" : "border border-gold-line bg-white"}`}>
              <span className="flex flex-col">
                <b className="text-[14px]">{e.label}</b>
                <span className={`text-[11px] ${main ? "text-white/80" : "text-muted-ink"}`}>
                  {e.date} · {e.count} {e.count === 1 ? "payment" : "payments"}
                </span>
              </span>
              <span className="font-display text-[19px] font-bold">{formatLKR(e.bookedCents)}</span>
            </li>
          );
        })}
      </ul>
      <div className={`${card} flex flex-col gap-2`}>
        <b className="font-display text-[18px]">Who&apos;s paying</b>
        <div role="img" aria-label={split.map((r) => `${r.label} ${r.pct} percent`).join(", ")} className="flex h-4 gap-[3px] overflow-hidden rounded-full">
          {split
            .filter((r) => r.pct > 0)
            .map((r) => (
              <span key={r.key} className={`${PAYER_BG[r.key]} motion-safe:transition-[flex-grow] motion-safe:duration-500`} style={{ flexGrow: r.pct }} />
            ))}
        </div>
        <ul className="flex flex-col gap-1 text-[12px]">
          {split.map((r) => (
            <li key={r.key} className="flex items-center gap-2">
              <span className={`size-3 rounded ${PAYER_BG[r.key]}`} />
              <span className="flex-1">{r.label}</span>
              <b>{formatLKR(r.cents)}</b>
              <span className="w-9 text-right text-muted-ink">{r.pct}%</span>
            </li>
          ))}
        </ul>
        <span className="text-[11px] text-muted-ink">Share of what&apos;s been paid so far.</span>
      </div>
    </>
  );
}

/* 8. Plan it together */
export function TogetherScreen() {
  const { s, act } = useDemo();
  const id = useId();
  const [name, setName] = useState("");
  const [role, setRole] = useState<"edit" | "view">("view");
  return (
    <>
      <b className="font-display text-[22px]">Your people</b>
      <ul className="flex flex-col gap-1.5">
        {s.people.map((p, i) => (
          <li key={`${p.name}-${i}`} className="flex items-center gap-2.5 rounded-2xl border border-gold-line bg-white px-3 py-2" style={p.pending ? { animation: "pop-in 380ms var(--ease-spring) both" } : undefined}>
            <span className={`flex size-8 flex-none items-center justify-center rounded-full text-[13px] font-extrabold text-white ${["bg-kandyan-red", "bg-antique-gold", "bg-charcoal", "bg-betel-green"][i % 4]}`}>
              {p.name[0]?.toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <b className="truncate text-[13px]">{p.name}</b>
              <span className={`text-[11px] ${p.pending ? "font-bold text-gold-ink" : "text-muted-ink"}`}>{p.who}</span>
            </span>
            <span className="rounded-full bg-sandal px-2.5 py-1 text-[11px] font-bold">{p.role === "owner" ? "Owner" : p.role === "edit" ? "Can edit" : "Can view"}</span>
          </li>
        ))}
      </ul>
      <form
        className={`${card} flex flex-col gap-2`}
        onSubmit={(e) => {
          e.preventDefault();
          act({ type: "invite", name, role });
          setName("");
        }}
      >
        <label htmlFor={`${id}-who`} className="text-[13px] font-bold">
          Invite someone
        </label>
        <input
          id={`${id}-who`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Thaththa, Akka, your planner…"
          autoComplete="off"
          className="min-h-11 rounded-xl border-2 border-gold-line-strong bg-ivory px-3 text-[14px] outline-none focus:border-antique-gold"
        />
        <Segmented
          label="They can"
          value={role}
          onChange={setRole}
          options={[
            { value: "view", label: "Can view" },
            { value: "edit", label: "Can edit" },
          ]}
        />
        <button type="submit" disabled={!name.trim()} className="min-h-11 rounded-full bg-kandyan-red text-[13px] font-bold text-white disabled:opacity-50">
          Send invite
        </button>
      </form>
      <div className="flex flex-col gap-1">
        <b className="px-1 text-[13px]">Recent activity</b>
        <ul aria-live="polite" className="flex flex-col divide-y divide-gold-line rounded-2xl bg-white/70 px-3">
          {s.activity.slice(0, 3).map((a, i) => (
            <li key={`${a.text}-${i}`} className="flex flex-col py-1.5 text-[12px]">
              <b>{a.text}</b>
              <span className="text-[11px] text-muted-ink">{a.when}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
