"use client";

import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import { createWedding } from "@/lib/actions/wedding";
import { addDays, daysUntil, formatDate, parseLocalDate, toInputDate } from "@/lib/dates";
import { formatLKR, parseAmount, toLakhs } from "@/lib/money";
import type { TryBudget } from "@/lib/try-budget";
import {
  BUDGET_CHIPS,
  EXTRA_EVENTS,
  PAYER_OPTIONS,
  STYLE_OPTIONS,
  SUGGESTED_EVENTS,
  budgetStep,
  dateStep,
  eventsStep,
  namesStep,
  styleStep,
} from "@/lib/validation/wedding";
import { fieldErrors, type FieldErrors } from "@/lib/validation/auth";
import { Field, FormAlert } from "@/components/auth/fields";
import { Chip, ChipRow } from "@/components/ui/Chip";

type Kind = (typeof EXTRA_EVENTS)[number]["kind"];
type Style = (typeof STYLE_OPTIONS)[number]["value"];
type PayerKey = (typeof PAYER_OPTIONS)[number]["key"];

const STEPS = 5;
const SLIDER_MIN = 5; // lakhs
const SLIDER_MAX = 200; // lakhs (2 crore)

const MATE = [
  { src: "/images/mate-wave.webp", alt: "Mate the elephant waving hello" },
  { src: "/images/mate-celebrate.webp", alt: "Mate the elephant celebrating" },
  { src: "/images/mate-start.webp", alt: "Mate the elephant ready to plan" },
  { src: "/images/mate-start.webp", alt: "Mate the elephant ready to plan" },
  { src: "/images/mate-till.webp", alt: "Mate the elephant holding a gold money box" },
];

/** `initial`: the budget and style tried on the landing page, if any. */
export function OnboardingWizard({ firstName, initial }: { firstName: string; initial?: TryBudget | null }) {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [yourName, setYourName] = useState(firstName);
  const [partnerName, setPartnerName] = useState("");
  const [side, setSide] = useState<"bride" | "groom" | "planner" | undefined>();
  const [weddingDate, setWeddingDate] = useState("");
  const [poruwaTime, setPoruwaTime] = useState("");
  const [style, setStyle] = useState<Style | "">(initial?.style ?? "");
  const [payers, setPayers] = useState<PayerKey[]>(["bride", "groom", "couple"]);
  const [events, setEvents] = useState<Partial<Record<Kind, string>>>({});
  const [eventsTouched, setEventsTouched] = useState(false);
  const [totalBudget, setTotalBudget] = useState(() => {
    const cents = initial ? parseAmount(initial.budget) : null;
    return cents ? formatLKR(cents).replace("Rs. ", "") : "5,000,000";
  });
  const [guests, setGuests] = useState(250);

  const wDate = parseLocalDate(weddingDate);
  const budgetCents = parseAmount(totalBudget);
  const speech = useMemo(() => {
    const you = yourName.trim() || "friend";
    return [
      "Ayubowan! I'm Mate. I'll help you plan every rupee. First, who's getting married?",
      `Lovely, ${you}! When is the big day? You can change it later.`,
      "Every wedding is different. Tell me how you're doing yours and who's paying.",
      "Which other events are you planning? Tick the ones you need.",
      `Last one, ${you}! A rough number is fine. You can change it any time.`,
    ][step];
  }, [step, yourName]);

  function eventPayload() {
    return EXTRA_EVENTS.filter((e) => events[e.kind] !== undefined).map((e) => ({ kind: e.kind, date: events[e.kind]! }));
  }

  /** Validate the current step; returns true when it's OK to move on. */
  function check(): boolean {
    const schemas = [
      () => namesStep.safeParse({ yourName, partnerName, side }),
      () => dateStep.safeParse({ weddingDate, poruwaTime }),
      () => styleStep.safeParse({ style, payers }),
      () => eventsStep.safeParse({ events: eventPayload() }),
      () => budgetStep.safeParse({ totalBudget, guests }),
    ];
    const r = schemas[step]();
    if (!r.success) {
      setErrors(fieldErrors(r.error));
      return false;
    }
    if (step === 1 && wDate && daysUntil(wDate) < 0) {
      setErrors({ weddingDate: "That date has passed. Please pick your wedding date." });
      return false;
    }
    setErrors({});
    return true;
  }

  function next() {
    setAlert(null);
    if (!check()) return;
    if (step === 2 && !eventsTouched && wDate) {
      // Pre-tick the usual events for this style, with dates around the wedding day.
      const suggested = SUGGESTED_EVENTS[style as Style] ?? [];
      setEvents(
        Object.fromEntries(
          EXTRA_EVENTS.filter((e) => suggested.includes(e.kind)).map((e) => [e.kind, toInputDate(addDays(wDate, e.offsetDays))]),
        ),
      );
    }
    if (step < STEPS - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    startTransition(async () => {
      const res = await createWedding({
        yourName,
        partnerName,
        side,
        weddingDate,
        poruwaTime,
        style,
        payers,
        events: eventPayload(),
        totalBudget,
        guests,
      });
      // On success the action redirects to the dashboard, so we only land here on an error.
      if (res && !res.ok) setAlert(res.error);
    });
  }

  function back() {
    setErrors({});
    setAlert(null);
    setStep(Math.max(0, step - 1));
  }

  function toggleEvent(kind: Kind, offsetDays: number) {
    setEventsTouched(true);
    setEvents((cur) => {
      const copy = { ...cur };
      if (copy[kind] !== undefined) delete copy[kind];
      else copy[kind] = wDate ? toInputDate(addDays(wDate, offsetDays)) : "";
      return copy;
    });
  }

  const sliderLakhs = budgetCents ? Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, Math.round(budgetCents / 100 / 100_000))) : 50;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-[1100px] flex-wrap items-center justify-end gap-3 px-5">
        <div className="flex min-w-[200px] flex-[0_1_320px] items-center gap-3">
          <div className="grid flex-1 grid-cols-5 gap-1.5" role="img" aria-label={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className={`h-2 rounded-full ${i < step ? "bg-kandyan-red" : i === step ? "bg-antique-gold" : "bg-sandal"}`} />
            ))}
          </div>
          <span className="text-[13px] font-bold whitespace-nowrap text-muted-ink">
            Step {step + 1} of {STEPS}
          </span>
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-wrap items-center gap-8 px-5 pt-4 pb-14">
        {/* Mate and the speech bubble */}
        <div className="flex min-w-0 flex-[1_1_340px] flex-wrap items-end gap-4">
          <div className="rounded-arch relative hidden aspect-[4/5] w-full max-w-[380px] overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold sm:block">
            <Image key={step} src={MATE[step].src} alt={MATE[step].alt} fill loading="eager" sizes="380px" className="mate object-contain object-bottom p-4" />
          </div>
          <div className="flex w-full items-end gap-3 sm:w-auto">
            <div className="relative size-16 flex-none overflow-hidden rounded-t-full border-2 border-antique-gold bg-sandal sm:hidden">
              <Image key={step} src={MATE[step].src} alt="" fill sizes="64px" className="mate object-contain object-bottom p-1" />
            </div>
            <p
              aria-live="polite"
              className="max-w-[420px] rounded-[22px_22px_22px_6px] border border-gold-line bg-white px-[18px] py-3.5 text-[15px] leading-relaxed shadow-gold"
            >
              {speech}
            </p>
          </div>
        </div>

        {/* The question */}
        <form
          className="flex min-w-0 flex-[1_1_420px] flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          noValidate
        >
          {step === 0 && (
            <>
              <h1 className="text-[32px] leading-tight sm:text-[38px]">Who&apos;s getting married?</h1>
              <div className="flex flex-col gap-4 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold">
                <div className="grid gap-4 min-[440px]:grid-cols-2">
                  <Field
                    label="Your first name"
                    autoComplete="given-name"
                    value={yourName}
                    onChange={(e) => setYourName(e.target.value)}
                    error={errors.yourName}
                  />
                  <Field
                    label="Your partner's first name"
                    autoComplete="off"
                    placeholder="Kasun"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    error={errors.partnerName}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-extrabold text-muted-ink">You are… (optional)</span>
                  <ChipRow label="You are">
                    {(
                      [
                        ["bride", "The bride"],
                        ["groom", "The groom"],
                        ["planner", "Helping them plan"],
                      ] as const
                    ).map(([value, label]) => (
                      <Chip key={value} pressed={side === value} onClick={() => setSide(side === value ? undefined : value)}>
                        {label}
                      </Chip>
                    ))}
                  </ChipRow>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="text-[32px] leading-tight sm:text-[38px]">When is your wedding day?</h1>
              <div className="flex flex-col gap-4 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold">
                <Field
                  label="Wedding date"
                  type="date"
                  min={toInputDate(new Date())}
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  error={errors.weddingDate}
                />
                {wDate && daysUntil(wDate) >= 0 && (
                  <p className="-mt-2 self-start rounded-full bg-gold-soft px-3 py-1.5 text-[13px] font-bold text-gold-ink">
                    {daysUntil(wDate) === 0 ? "That's today!" : `${daysUntil(wDate)} days to go · ${formatDate(wDate)}`}
                  </p>
                )}
                <Field
                  label="Poruwa or nekath time (optional)"
                  type="time"
                  value={poruwaTime}
                  onChange={(e) => setPoruwaTime(e.target.value)}
                  error={errors.poruwaTime}
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-[32px] leading-tight sm:text-[38px]">What kind of wedding?</h1>
              <div role="radiogroup" aria-label="Wedding style" className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(190px,1fr))]">
                {STYLE_OPTIONS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={style === s.value}
                    onClick={() => {
                      setStyle(s.value);
                      setEventsTouched(false);
                    }}
                    className={`flex min-h-[76px] flex-col items-start justify-center gap-0.5 rounded-tile border-2 px-4 py-3 text-left ${
                      style === s.value ? "border-kandyan-red bg-kandyan-red text-white" : "border-gold-line bg-white text-ink hover:border-antique-gold"
                    }`}
                  >
                    <b className="text-[16px]">{s.label}</b>
                    <span className={`text-[13px] ${style === s.value ? "text-white/85" : "text-muted-ink"}`}>{s.hint}</span>
                  </button>
                ))}
              </div>
              {errors.style && <p className="-mt-2 text-sm font-bold text-amber-ink">{errors.style}</p>}
              <div className="flex flex-col gap-2 rounded-[24px] border border-gold-line bg-white p-5 shadow-gold">
                <span className="font-bold">Who&apos;s paying?</span>
                <span className="-mt-1 text-[13px] text-muted-ink">Tick everyone who&apos;s chipping in. You&apos;ll pick a payer for each expense.</span>
                <ChipRow label="Who's paying">
                  {PAYER_OPTIONS.map((p) => (
                    <Chip
                      key={p.key}
                      pressed={payers.includes(p.key)}
                      onClick={() => setPayers((cur) => (cur.includes(p.key) ? cur.filter((k) => k !== p.key) : [...cur, p.key]))}
                    >
                      {p.label}
                    </Chip>
                  ))}
                </ChipRow>
                {errors.payers && <p className="text-sm font-bold text-amber-ink">{errors.payers}</p>}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="text-[32px] leading-tight sm:text-[38px]">Which events are you planning?</h1>
              <div className="flex flex-col gap-3 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-kandyan-red px-4 py-3 text-white">
                  <b>Wedding day</b>
                  <span className="text-[13px] text-white/85">{wDate ? formatDate(wDate) : ""}</span>
                </div>
                {EXTRA_EVENTS.map((e) => {
                  const on = events[e.kind] !== undefined;
                  return (
                    <div key={e.kind} className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 px-3 py-2 ${on ? "border-antique-gold bg-ivory" : "border-gold-line"}`}>
                      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 font-bold">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleEvent(e.kind, e.offsetDays)}
                          className="size-5 accent-kandyan-red"
                        />
                        {e.title}
                      </label>
                      {on && (
                        <input
                          type="date"
                          aria-label={`${e.title} date`}
                          value={events[e.kind]}
                          onChange={(ev) => {
                            setEventsTouched(true);
                            setEvents((cur) => ({ ...cur, [e.kind]: ev.target.value }));
                          }}
                          className="min-h-11 rounded-xl border-2 border-gold-line bg-white px-3 text-[15px]"
                        />
                      )}
                    </div>
                  );
                })}
                {errors.events && <p className="text-sm font-bold text-amber-ink">{errors.events}</p>}
                <p className="text-[13px] text-muted-ink">Not sure yet? Skip it. You can add events later.</p>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="text-[32px] leading-tight sm:text-[38px]">What&apos;s your total wedding budget?</h1>
              <div className="flex flex-col gap-3.5 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold">
                <label htmlFor="budget" className="text-[13px] font-bold text-muted-ink">
                  Total budget for all events
                </label>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-[22px] font-bold text-muted-ink num">Rs.</span>
                  <input
                    id="budget"
                    inputMode="decimal"
                    autoComplete="off"
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                    onBlur={() => budgetCents && setTotalBudget(formatLKR(budgetCents).replace("Rs. ", ""))}
                    aria-invalid={Boolean(errors.totalBudget)}
                    aria-describedby="budget-help"
                    className="min-w-0 flex-1 bg-transparent font-display text-[40px] font-bold text-ink outline-none num"
                  />
                </div>
                <span id="budget-help" className="self-start rounded-full bg-gold-soft px-3 py-1.5 text-[13px] font-bold text-gold-ink">
                  {budgetCents ? `= ${toLakhs(budgetCents) || formatLKR(budgetCents)}` : "Type 50L for 50 lakhs"} · tip: type &quot;50L&quot;
                </span>
                {errors.totalBudget && <p className="text-sm font-bold text-amber-ink">{errors.totalBudget}</p>}
                <input
                  type="range"
                  aria-label="Budget in lakhs"
                  min={SLIDER_MIN}
                  max={SLIDER_MAX}
                  step={1}
                  value={sliderLakhs}
                  onChange={(e) => setTotalBudget(formatLKR(Number(e.target.value) * 100_000 * 100).replace("Rs. ", ""))}
                  className="my-1 h-2.5 w-full accent-kandyan-red"
                />
                <ChipRow label="Budget shortcuts">
                  {BUDGET_CHIPS.map((c) => {
                    const cents = parseAmount(c.value)!;
                    return (
                      <Chip key={c.value} pressed={budgetCents === cents} onClick={() => setTotalBudget(formatLKR(cents).replace("Rs. ", ""))}>
                        {c.label}
                      </Chip>
                    );
                  })}
                </ChipRow>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-gold-line bg-white px-[18px] py-4 shadow-gold">
                <div className="flex flex-col">
                  <span className="font-bold">Wedding day guests</span>
                  <span className="text-[13px] text-muted-ink">A rough guess is fine</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Fewer guests"
                    onClick={() => setGuests((g) => Math.max(0, g - 10))}
                    className="size-11 rounded-full bg-sandal text-[22px] font-bold text-kandyan-red"
                  >
                    −
                  </button>
                  <input
                    aria-label="Guests"
                    inputMode="numeric"
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value.replace(/\D/g, "")) || 0)}
                    className="w-16 bg-transparent text-center font-display text-[26px] font-bold outline-none num"
                  />
                  <button
                    type="button"
                    aria-label="More guests"
                    onClick={() => setGuests((g) => Math.min(5000, g + 10))}
                    className="size-11 rounded-full bg-sandal text-[22px] font-bold text-kandyan-red"
                  >
                    +
                  </button>
                </div>
                {errors.guests && <p className="w-full text-sm font-bold text-amber-ink">{errors.guests}</p>}
              </div>
            </>
          )}

          {alert && <FormAlert>{alert}</FormAlert>}

          <div className="flex flex-wrap items-center gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={back}
                className="min-h-[52px] rounded-full border-2 border-gold-line-strong bg-white px-5 font-bold text-kandyan-red"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              disabled={pending}
              className="flex min-h-14 flex-[1_1_220px] items-center justify-center gap-2.5 rounded-full bg-kandyan-red px-6 text-[17px] font-extrabold text-white disabled:opacity-60"
            >
              {step < STEPS - 1 ? "Next" : pending ? "Building your budget…" : "Build our budget"}
              {step === STEPS - 1 && !pending && (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                </svg>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
