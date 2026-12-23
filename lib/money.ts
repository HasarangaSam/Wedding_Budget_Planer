/**
 * Money helpers. Amounts are always integer cents (Rs. 1 = 100 cents). Pure, unit tested.
 * Sri Lankans talk in lakhs (1 lakh = Rs. 100,000) and crores (1 crore = Rs. 10,000,000).
 */

const UNITS: Record<string, number> = {
  k: 1_000,
  thousand: 1_000,
  l: 100_000,
  lk: 100_000,
  lac: 100_000,
  lakh: 100_000,
  lakhs: 100_000,
  m: 1_000_000,
  mn: 1_000_000,
  million: 1_000_000,
  cr: 10_000_000,
  crore: 10_000_000,
  crores: 10_000_000,
};

/** Biggest amount we accept at all (Rs. 10 billion): anything bigger is a typo. */
export const MAX_RUPEES = 10_000_000_000;
/** Above this (Rs. 50 million) we ask "Did you mean…?" but still allow it. */
export const WARN_RUPEES = 50_000_000;

/**
 * "50000" → 5,000,000 cents · "12.5L" → 125,000,000 · "50k" → 5,000,000 · "1.2 mn" · "1 crore"
 * "Rs. 1,50,000" (Indian grouping) → 15,000,000 · "1500.50" → 150,050.
 * Returns null for anything not understood, zero, negative or absurdly large.
 */
export function parseAmount(raw: string): number | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/^(rs\.?|lkr|රු\.?)\s*/u, "")
    .replace(/[,\s]/g, (m) => (m === "," ? "" : " "))
    .trim();
  const match = /^(\d+(?:\.\d+)?|\.\d+)\s*([a-z]+)?\.?$/.exec(s);
  if (!match) return null;
  const [, num, unit] = match;
  const factor = unit ? UNITS[unit] : 1;
  if (!factor) return null;
  // Work in cents with integer maths to avoid float errors (12.5 × 100,000 × 100).
  const [whole, frac = ""] = num.split(".");
  const decimals = frac.length;
  if (factor === 1 && decimals > 2) return null; // "Rs. 10.505" is not a real amount
  const scaled = BigInt((whole || "0") + frac) * BigInt(factor) * BigInt(100);
  const divisor = BigInt(10) ** BigInt(decimals);
  if (scaled % divisor !== BigInt(0)) return null; // "1.234567L" would land on a fraction of a cent
  const cents = scaled / divisor;
  if (cents <= BigInt(0) || cents > BigInt(MAX_RUPEES) * BigInt(100)) return null;
  return Number(cents);
}

const fmt0 = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 125,000,000 → "Rs. 1,250,000". Cents show only when there are some (or `decimals: true`). */
export function formatLKR(cents: number, opts: { decimals?: boolean } = {}): string {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const showCents = opts.decimals || abs % 100 !== 0;
  const text = showCents ? fmt2.format(abs / 100) : fmt0.format(Math.round(abs / 100));
  return `${negative ? "-" : ""}Rs. ${text}`;
}

/** 125,000,000 → "12.5 lakhs" · 10,000,000 → "1 lakh" · below 1 lakh → "" (nothing to add). */
export function toLakhs(cents: number): string {
  const rupees = cents / 100;
  if (rupees < 100_000) return "";
  const lakhs = Math.round((rupees / 100_000) * 100) / 100;
  const text = Number.isInteger(lakhs) ? String(lakhs) : lakhs.toFixed(2).replace(/0$/, "");
  return `${text} ${lakhs === 1 ? "lakh" : "lakhs"}`;
}

/** Friendly check for big numbers: "That's Rs. 120,000,000. Did you mean Rs. 1,200,000?" */
export function amountWarning(cents: number): string | null {
  if (cents / 100 <= WARN_RUPEES) return null;
  return `That's ${formatLKR(cents)}. Is that right? Check for extra zeros.`;
}

/** Whole-percent share, safe when the total is 0. */
export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}
