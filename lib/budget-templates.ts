/** Default budget splits per wedding style. Pure functions, unit tested. See docs/02-product-plan.md §6. */

export type WeddingStyle = "sinhala-buddhist" | "tamil-hindu" | "muslim" | "christian" | "mixed" | "custom";

export type TemplateCategory = { key: string; name: string; icon: string; pct: number };

const BASE: TemplateCategory[] = [
  { key: "venue", name: "Venue & food", icon: "plate", pct: 40 },
  { key: "liquor", name: "Liquor & drinks", icon: "glass", pct: 6 },
  { key: "photo", name: "Photography & video", icon: "camera", pct: 10 },
  { key: "decor", name: "Décor & Poruwa", icon: "flower", pct: 7 },
  { key: "bride", name: "Bride's dressing", icon: "saree", pct: 8 },
  { key: "groom", name: "Groom's costume", icon: "hat", pct: 3 },
  { key: "jewellery", name: "Jewellery & rings", icon: "ring", pct: 6 },
  { key: "music", name: "Music & drummers", icon: "drum", pct: 4 },
  { key: "rituals", name: "Rituals & nekath", icon: "lamp", pct: 2 },
  { key: "cake", name: "Cake & kavili", icon: "cake", pct: 2 },
  { key: "invitations", name: "Invitations", icon: "letter", pct: 2 },
  { key: "transport", name: "Transport", icon: "car", pct: 2 },
  { key: "gifts", name: "Gifts & thank-yous", icon: "gift", pct: 1 },
  { key: "honeymoon", name: "Honeymoon", icon: "palm", pct: 2 },
  { key: "buffer", name: "Safety cushion", icon: "shield", pct: 5 },
];

function adjust(changes: Record<string, number>, add: TemplateCategory[] = [], remove: string[] = []): TemplateCategory[] {
  const list = BASE.filter((c) => !remove.includes(c.key)).map((c) => ({ ...c, pct: changes[c.key] ?? c.pct }));
  return [...list, ...add];
}

export const TEMPLATES: Record<WeddingStyle, TemplateCategory[]> = {
  "sinhala-buddhist": BASE,
  // No liquor; mehendi night added; venue share takes the rest.
  muslim: adjust({ venue: 44, jewellery: 7 }, [{ key: "mehendi", name: "Mehendi night", icon: "hand", pct: 1 }], ["liquor"]),
  // More jewellery (thali) and rituals.
  "tamil-hindu": adjust({ liquor: 2, jewellery: 10, rituals: 4, venue: 38 }),
  christian: adjust({ rituals: 1, cake: 3 }),
  mixed: BASE,
  custom: BASE,
};

export function templateTotalPct(style: WeddingStyle): number {
  return TEMPLATES[style].reduce((sum, c) => sum + c.pct, 0);
}

/**
 * Turn a style's percentages into planned amounts (integer cents) that add up EXACTLY to the total.
 * Each category is floored; leftover cents go to the buffer (or the last category).
 */
export function buildCategories(style: WeddingStyle, totalBudgetCents: number) {
  if (!Number.isInteger(totalBudgetCents) || totalBudgetCents < 0) throw new Error("Total must be whole cents");
  const tpl = TEMPLATES[style];
  const pctTotal = tpl.reduce((sum, c) => sum + c.pct, 0);
  const rows = tpl.map((c, i) => ({
    key: c.key,
    name: c.name,
    icon: c.icon,
    sortOrder: i,
    plannedCents: Math.floor((totalBudgetCents * c.pct) / pctTotal),
  }));
  const leftover = totalBudgetCents - rows.reduce((sum, r) => sum + r.plannedCents, 0);
  const target = rows.find((r) => r.key === "buffer") ?? rows[rows.length - 1];
  target.plannedCents += leftover;
  return rows;
}
