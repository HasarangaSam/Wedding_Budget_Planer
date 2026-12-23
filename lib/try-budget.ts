/**
 * The landing page's "Try it" budget, handed to the onboarding wizard after sign-up so the couple
 * doesn't type it twice. It travels in a short-lived first-party cookie (1 hour) that only the
 * onboarding page reads; creating the wedding deletes it. Pure helpers, safe on client and server.
 */
import { parseAmount } from "@/lib/money";
import { STYLE_OPTIONS } from "@/lib/validation/wedding";

export const TRY_KEY = "mm-try";
export const TRY_MAX_AGE = 60 * 60; // seconds

type Style = (typeof STYLE_OPTIONS)[number]["value"];
export type TryBudget = { budget: string; style: Style };

/** The cookie's value for a try-out. */
export function encodeTryBudget(v: TryBudget): string {
  return encodeURIComponent(JSON.stringify(v));
}

/** Parse the cookie's value; anything odd (old shape, bad amount, unknown style) gives null. */
export function parseTryBudget(raw: string | null | undefined): TryBudget | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw)) as Partial<TryBudget>;
    if (typeof v.budget !== "string" || !parseAmount(v.budget)) return null;
    if (!STYLE_OPTIONS.some((s) => s.value === v.style)) return null;
    return { budget: v.budget, style: v.style as Style };
  } catch {
    return null;
  }
}
