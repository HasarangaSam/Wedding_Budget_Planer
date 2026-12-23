"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { buildCategories, type WeddingStyle } from "@/lib/budget-templates";
import { formatLKR, parseAmount, toLakhs } from "@/lib/money";
import { encodeTryBudget, TRY_KEY, TRY_MAX_AGE } from "@/lib/try-budget";
import { STYLE_OPTIONS } from "@/lib/validation/wedding";

const STYLES = STYLE_OPTIONS.filter((s) => s.value !== "custom");
const QUICK = ["25L", "40L", "60L", "1 crore"];
const SHOWN = 6;

/**
 * The landing hero's live demo: type a budget the way you'd say it, pick a wedding style, and the
 * ready-made budget builds itself with the app's real parser (lib/money) and templates
 * (lib/budget-templates). Nothing leaves the browser.
 */
export function BudgetPlayground({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const inputId = useId();
  const [raw, setRaw] = useState("40L");
  const [style, setStyle] = useState<WeddingStyle>("sinhala-buddhist");
  const cents = parseAmount(raw);
  // Keep the last good result on screen while someone is halfway through typing.
  const [lastGood, setLastGood] = useState(4_000_000_00);
  if (cents && cents !== lastGood) setLastGood(cents);
  const total = cents ?? lastGood;

  const rows = useMemo(() => {
    const all = buildCategories(style, total);
    const cushion = all.find((r) => r.key === "buffer");
    const top = all.filter((r) => r.key !== "buffer").sort((a, b) => b.plannedCents - a.plannedCents);
    return { top: top.slice(0, SHOWN), rest: top.length - SHOWN, cushion, biggest: top[0]?.plannedCents ?? 1 };
  }, [style, total]);

  function start() {
    // For the onboarding wizard after sign-up, so they don't type it twice. Only a good amount is kept.
    if (cents) {
      const secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${TRY_KEY}=${encodeTryBudget({ budget: raw, style })}; Max-Age=${TRY_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
    }
    router.push(signedIn ? "/home" : "/register");
  }

  const lakhs = cents ? toLakhs(cents) : "";
  return (
    <div className="relative rounded-[28px] border-2 border-gold-line bg-white p-4 shadow-[0_40px_80px_-48px_rgb(110_74_14/0.7)] sm:p-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-[15px] font-bold text-ink">
          Try it: what&apos;s your total budget?
        </label>
        <div
          className={`flex items-baseline gap-2 rounded-2xl border-2 bg-ivory px-4 py-2 transition-colors focus-within:border-antique-gold ${cents ? "border-gold-line-strong" : "border-amber-line"}`}
        >
          <span className="font-display text-[22px] font-bold text-muted-ink">Rs.</span>
          <input
            id={inputId}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${inputId}-read`}
            className="min-w-0 flex-1 bg-transparent font-display !text-[40px] leading-tight font-bold text-ink outline-none"
          />
        </div>
        <p id={`${inputId}-read`} aria-live="polite" className={`min-h-6 text-[15px] font-bold ${cents ? "text-green-ink" : "text-amber-ink"}`}>
          {cents ? `= ${formatLKR(cents)}${lakhs ? ` · ${lakhs}` : ""}` : "Type it the way you say it: 40L, 25 lakhs or 3,500,000"}
        </p>
        <ChipRow label="Quick amounts">
          {QUICK.map((q) => (
            <Chip key={q} size="sm" pressed={raw === q} onClick={() => setRaw(q)}>
              {q}
            </Chip>
          ))}
        </ChipRow>
      </div>

      <div className="mt-4 flex flex-col gap-1.5">
        <span id={`${inputId}-style`} className="text-[15px] font-bold text-ink">
          What kind of wedding?
        </span>
        <div role="radiogroup" aria-labelledby={`${inputId}-style`} className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={style === s.value}
              onClick={() => setStyle(s.value)}
              className={`min-h-11 rounded-full border-2 px-3.5 text-sm font-bold transition-colors ${
                style === s.value ? "border-kandyan-red bg-kandyan-red text-white" : "border-gold-line-strong bg-white text-ink hover:border-antique-gold"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-[22px] bg-ivory p-3 sm:p-4">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="font-display text-[22px] leading-tight">Your ready-made budget</h2>
          <span className="text-[13px] font-bold text-muted-ink">{STYLES.find((s) => s.value === style)?.hint}</span>
        </div>
        <ul className="mt-2 flex flex-col gap-1.5">
          {rows.top.map((r, i) => (
            <li key={r.key} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2">
              <CategoryIcon icon={r.icon} index={i} size={36} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[14px] font-bold">{r.name}</span>
                  <span className="flex-none font-display text-[19px] font-bold">{formatLKR(r.plannedCents)}</span>
                </div>
                <span className="h-1.5 overflow-hidden rounded-full bg-sandal">
                  <span
                    className="block h-full rounded-full bg-betel-green motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-[var(--ease-out-soft)]"
                    style={{ width: `${Math.max(4, (r.plannedCents / rows.biggest) * 100)}%` }}
                  />
                </span>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 px-1 text-[13px] font-semibold text-muted-ink">
          + {rows.rest} more categories, and {rows.cushion ? formatLKR(rows.cushion.plannedCents) : "5%"} kept aside as a safety cushion.
        </p>
      </div>

      <button
        type="button"
        onClick={start}
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-kandyan-red px-6 text-[17px] font-extrabold text-white transition-transform active:scale-[0.98]"
      >
        {signedIn ? "Open my wedding" : "Start with this budget"}
      </button>
      <p className="mt-2 text-center text-[13px] text-muted-ink">Free. Nothing is saved until you sign up.</p>
    </div>
  );
}
