"use client";

import { useId } from "react";
import { amountWarning, formatLKR, parseAmount, toLakhs } from "@/lib/money";

/** Amount text box that understands "3.5L" / "50k" and shows the real amount underneath. */
export function AmountField({
  label,
  value,
  onChange,
  error,
  allowZero = false,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  allowZero?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  const zero = allowZero && value.trim() === "0";
  const cents = zero ? 0 : parseAmount(value);
  const helper =
    value.trim() === ""
      ? "Tip: type 3.5L for 3.5 lakhs"
      : cents === null
        ? "Type a number, like 350000 or 3.5L"
        : `= ${formatLKR(cents)}${toLakhs(cents) ? ` · ${toLakhs(cents)}` : ""}`;
  const warn = cents ? amountWarning(cents) : null;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-extrabold text-muted-ink">
        {label}
      </label>
      <div className="flex min-h-12 items-baseline gap-2 rounded-2xl border-2 border-gold-line bg-white px-4 focus-within:border-antique-gold">
        <span className="font-display text-lg font-bold text-muted-ink num">Rs.</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-help`}
          className="min-h-11 min-w-0 flex-1 bg-transparent font-display text-[24px] font-bold outline-none num"
        />
      </div>
      <p id={`${id}-help`} className={`text-[13px] font-bold ${error ? "text-amber-ink" : "text-gold-ink"}`}>
        {error ?? warn ?? helper}
      </p>
    </div>
  );
}
