"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { createContext, useContext, useReducer } from "react";
import { demoReducer, initialDemo, type DemoAction, type DemoState } from "@/lib/demo-wedding";
import { encodeTryBudget, TRY_KEY, TRY_MAX_AGE } from "@/lib/try-budget";
import { parseAmount } from "@/lib/money";

/**
 * One demo wedding shared by every phone on the landing page, so what you do in one step shows up
 * in the others. Lives only in this tab; a reload starts it fresh.
 */
type Ctx = { s: DemoState; act: (a: DemoAction) => void; signedIn: boolean };
const DemoCtx = createContext<Ctx | null>(null);

export function DemoProvider({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  const [s, act] = useReducer(demoReducer, undefined, initialDemo);
  return <DemoCtx.Provider value={{ s, act, signedIn }}>{children}</DemoCtx.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoCtx);
  if (!ctx) throw new Error("useDemo needs a DemoProvider");
  return ctx;
}

/** Sign up with the budget and style tried in the demo; onboarding fills them in (D20). */
export function StartWithBudget({ className = "" }: { className?: string }) {
  const { s, signedIn } = useDemo();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (parseAmount(s.budgetRaw)) {
          const secure = location.protocol === "https:" ? "; Secure" : "";
          document.cookie = `${TRY_KEY}=${encodeTryBudget({ budget: s.budgetRaw, style: s.style })}; Max-Age=${TRY_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
        }
        router.push(signedIn ? "/home" : "/register");
      }}
      className={`inline-flex min-h-12 items-center justify-center rounded-full bg-kandyan-red px-6 text-[17px] font-extrabold text-white transition-transform active:scale-[0.98] ${className}`}
    >
      {signedIn ? "Open my wedding" : "Start with this budget"}
    </button>
  );
}

/**
 * A phone around a demo screen. `fill` gives it a fixed height (the desktop sticky phone) and lets
 * the screen scroll inside; otherwise it grows with its content (phones, where the page scrolls).
 */
export function Phone({ title, label, fill = false, children }: { title: string; label: string; fill?: boolean; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      className={`mx-auto w-full max-w-[380px] rounded-[46px] bg-ink p-[9px] shadow-[0_50px_90px_-40px_rgb(43_26_18/0.65),inset_0_0_0_2px_rgb(255_255_255/0.08)] ${fill ? "h-full" : ""}`}
    >
      <div className={`flex flex-col overflow-hidden rounded-[38px] bg-ivory ${fill ? "h-full" : ""}`}>
        <div aria-hidden="true" className="flex h-9 flex-none items-center justify-between px-7 pt-1 text-[12px] font-bold text-ink">
          <span>9:41</span>
          <span className="h-[22px] w-[86px] rounded-full bg-ink" />
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-4 rounded-[3px] border-[1.5px] border-ink" />
          </span>
        </div>
        <div className="flex flex-none items-center justify-between gap-2 border-b border-gold-line px-4 pb-2.5">
          <Image src="/images/logo.webp" alt="" width={110} height={22} className="h-[22px] w-auto" />
          <span className="truncate text-[13px] font-bold text-muted-ink">{title}</span>
        </div>
        <div className={`flex min-h-0 flex-col gap-3 p-3.5 ${fill ? "no-scrollbar flex-1 overflow-y-auto overscroll-contain" : ""}`}>{children}</div>
      </div>
    </div>
  );
}

/* Small building blocks for the demo screens, sized for a phone but still 44 px to tap. */

export function Pill({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`min-h-11 flex-none rounded-full border-2 px-3 text-[13px] font-bold transition-colors ${
        on ? "border-kandyan-red bg-kandyan-red text-white" : "border-gold-line-strong bg-white text-ink hover:border-antique-gold"
      }`}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full border-2 border-gold-line bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-10 flex-1 rounded-full px-2 text-[13px] font-bold transition-colors ${value === o.value ? "bg-kandyan-red text-white" : "text-muted-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const card = "rounded-[20px] border border-gold-line bg-white p-3.5";

export function Bell({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function Tick({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
