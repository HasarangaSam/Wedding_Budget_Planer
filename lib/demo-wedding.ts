/**
 * The landing page's demo wedding (Nimali & Kasun). One small state object that every tour screen
 * reads, so an expense added in one step moves the ring, the payments and the split in the others.
 * Pure functions, unit tested; nothing is saved or sent. Money is integer cents, like the real app.
 */
import { buildCategories, type WeddingStyle } from "@/lib/budget-templates";
import { formatLKR, parseAmount } from "@/lib/money";

export type DemoPayer = "bride" | "groom" | "couple";
export type DemoEventKey = "engagement" | "wedding" | "homecoming";
export type DemoEmailKind = "payments" | "sunday" | "overPlan" | "receipts" | "countdown";

export type DemoPayment = {
  id: string;
  title: string; // vendor or what it was for
  vendor?: string;
  categoryKey: string;
  label: string; // Advance, Balance…
  amountCents: number;
  paid: boolean;
  /** Days from the demo's "today" (negative = in the past). */
  day: number;
  payer: DemoPayer;
  event: DemoEventKey;
};

export type DemoFile = { id: string; kind: "receipt" | "bank"; paymentId?: string };
export type DemoPerson = { name: string; who: string; role: "owner" | "edit" | "view"; pending?: boolean };

export type DemoState = {
  budgetRaw: string;
  totalCents: number; // last good total, kept while someone is mid-typing
  style: WeddingStyle;
  payments: DemoPayment[];
  files: DemoFile[];
  /** Cents moved into a category from the safety cushion. */
  moved: Record<string, number>;
  snoozed: string[];
  people: DemoPerson[];
  emails: Record<DemoEmailKind, boolean>;
  activity: { text: string; when: string }[];
  seq: number;
};

/** The demo's "today" and wedding day: fixed, so the server and browser draw the same page. */
const TODAY = Date.UTC(2026, 11, 23);
export const DEMO_WEDDING = { names: "Nimali & Kasun", date: "14 May 2027", daysToGo: 142 };

export const PAYERS: { key: DemoPayer; label: string }[] = [
  { key: "bride", label: "Bride's side" },
  { key: "groom", label: "Groom's side" },
  { key: "couple", label: "The two of us" },
];
export const EVENTS: { key: DemoEventKey; label: string; date: string }[] = [
  { key: "engagement", label: "Engagement", date: "18 Jan 2027" },
  { key: "wedding", label: "Poruwa day", date: "14 May 2027" },
  { key: "homecoming", label: "Homecoming", date: "16 May 2027" },
];
export const EMAIL_KINDS: { key: DemoEmailKind; label: string; hint: string }[] = [
  { key: "payments", label: "Payment reminders", hint: "7 days and 1 day before, on the day, and if it's late" },
  { key: "sunday", label: "Sunday week ahead", hint: "What's due in the next 7 days and what was paid" },
  { key: "overPlan", label: "Over-plan alerts", hint: "When a category is booked over its plan" },
  { key: "receipts", label: "Receipt nudges", hint: "When a payment has no proof yet" },
  { key: "countdown", label: "Countdown notes", hint: "100 days, 30 days, one week to go" },
];

const L = (lakhs: number) => Math.round(lakhs * 100_000 * 100);
const pay = (p: Omit<DemoPayment, "amountCents"> & { rs: number }): DemoPayment => {
  const { rs, ...rest } = p;
  return { ...rest, amountCents: rs * 100 };
};

export function initialDemo(): DemoState {
  return {
    budgetRaw: "40L",
    totalCents: L(40),
    style: "sinhala-buddhist",
    payments: [
      pay({ id: "p1", title: "Lotus Grand Hotel", vendor: "Lotus Grand Hotel", categoryKey: "venue", label: "Advance", rs: 300_000, paid: true, day: -120, payer: "couple", event: "wedding" }),
      pay({ id: "p2", title: "Lotus Grand Hotel", vendor: "Lotus Grand Hotel", categoryKey: "venue", label: "2nd payment", rs: 600_000, paid: false, day: 7, payer: "couple", event: "wedding" }),
      pay({ id: "p3", title: "Lotus Grand Hotel", vendor: "Lotus Grand Hotel", categoryKey: "venue", label: "Balance", rs: 600_000, paid: false, day: 100, payer: "couple", event: "wedding" }),
      pay({ id: "p4", title: "Shiran Photography", vendor: "Shiran Photography", categoryKey: "photo", label: "Advance", rs: 250_000, paid: true, day: -60, payer: "bride", event: "wedding" }),
      pay({ id: "p5", title: "Shiran Photography", vendor: "Shiran Photography", categoryKey: "photo", label: "Album & video", rs: 190_000, paid: true, day: -10, payer: "bride", event: "wedding" }),
      pay({ id: "p6", title: "Shiran Photography", vendor: "Shiran Photography", categoryKey: "photo", label: "Balance", rs: 75_000, paid: false, day: 30, payer: "bride", event: "wedding" }),
      pay({ id: "p7", title: "Ruwan's Drummers", vendor: "Ruwan's Drummers", categoryKey: "music", label: "Advance", rs: 25_000, paid: true, day: -20, payer: "groom", event: "wedding" }),
      pay({ id: "p8", title: "Ruwan's Drummers", vendor: "Ruwan's Drummers", categoryKey: "music", label: "Balance", rs: 25_000, paid: false, day: 142, payer: "groom", event: "wedding" }),
      pay({ id: "p9", title: "Engagement rings", categoryKey: "jewellery", label: "Paid in full", rs: 180_000, paid: true, day: -200, payer: "groom", event: "engagement" }),
      pay({ id: "p10", title: "Kandyan saree", categoryKey: "bride", label: "Advance", rs: 60_000, paid: true, day: -30, payer: "bride", event: "wedding" }),
      pay({ id: "p11", title: "Nekath reading", categoryKey: "rituals", label: "Paid in full", rs: 7_500, paid: true, day: -150, payer: "couple", event: "engagement" }),
      pay({ id: "p12", title: "Homecoming cake", categoryKey: "cake", label: "Kavili & cake", rs: 35_000, paid: false, day: 144, payer: "groom", event: "homecoming" }),
    ],
    files: [
      { id: "f1", kind: "bank", paymentId: "p1" },
      { id: "f2", kind: "receipt", paymentId: "p4" },
      { id: "f3", kind: "receipt", paymentId: "p7" },
      { id: "f4", kind: "receipt", paymentId: "p9" },
      { id: "f5", kind: "bank" },
    ],
    moved: {},
    snoozed: [],
    people: [
      { name: "Nimali", who: "Bride", role: "owner" },
      { name: "Kasun", who: "Groom", role: "edit" },
      { name: "Amma", who: "Nimali's mother", role: "view" },
    ],
    emails: { payments: true, sunday: true, overPlan: true, receipts: true, countdown: false },
    activity: [
      { text: "Kasun paid Rs. 25,000 to Ruwan's Drummers", when: "3 days ago" },
      { text: "Nimali added a receipt for Shiran Photography", when: "Last week" },
      { text: "Amma joined your wedding", when: "2 weeks ago" },
    ],
    seq: 100,
  };
}

/** "30 Dec" style date for a demo day. */
export function demoDate(day: number): string {
  return new Date(TODAY + day * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
export function demoMonthDay(day: number): { mon: string; day: string } {
  const d = new Date(TODAY + day * 86_400_000);
  return { mon: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }).toUpperCase(), day: String(d.getUTCDate()).padStart(2, "0") };
}
export function demoWhen(day: number): string {
  if (day === 0) return "Today";
  if (day === 1) return "Tomorrow";
  if (day > 0) return `In ${day} days`;
  return demoDate(day);
}

export type DemoAction =
  | { type: "budget"; raw: string }
  | { type: "style"; style: WeddingStyle }
  | { type: "markPaid"; id: string }
  | { type: "snooze"; id: string }
  | { type: "add"; amountCents: number; categoryKey: string; title: string; payer: DemoPayer; event: DemoEventKey; paid: boolean }
  | { type: "proof"; kind: "receipt" | "bank" }
  | { type: "moveFromCushion"; categoryKey: string }
  | { type: "invite"; name: string; role: "edit" | "view" }
  | { type: "email"; kind: DemoEmailKind }
  | { type: "reset" };

const log = (s: DemoState, text: string) => [{ text, when: "Just now" }, ...s.activity].slice(0, 5);

export function demoReducer(s: DemoState, a: DemoAction): DemoState {
  switch (a.type) {
    case "budget": {
      const cents = parseAmount(a.raw);
      // The cushion moves are in cents of the old plan; a new total starts the plan fresh.
      return { ...s, budgetRaw: a.raw, ...(cents && cents !== s.totalCents ? { totalCents: cents, moved: {} } : {}) };
    }
    case "style":
      return { ...s, style: a.style, moved: {} };
    case "markPaid": {
      const p = s.payments.find((x) => x.id === a.id);
      if (!p || p.paid) return s;
      return {
        ...s,
        payments: s.payments.map((x) => (x.id === a.id ? { ...x, paid: true, day: 0 } : x)),
        activity: log(s, `You paid ${formatLKR(p.amountCents)} to ${p.title}`),
      };
    }
    case "snooze":
      return s.snoozed.includes(a.id) ? s : { ...s, snoozed: [...s.snoozed, a.id] };
    case "add": {
      if (!Number.isInteger(a.amountCents) || a.amountCents <= 0) return s;
      const id = `p${s.seq}`;
      const p: DemoPayment = {
        id,
        title: a.title,
        categoryKey: a.categoryKey,
        label: a.paid ? "Paid" : "Due later",
        amountCents: a.amountCents,
        paid: a.paid,
        day: a.paid ? 0 : 21,
        payer: a.payer,
        event: a.event,
      };
      return { ...s, seq: s.seq + 1, payments: [...s.payments, p], activity: log(s, `You added ${formatLKR(a.amountCents)} for ${a.title}`) };
    }
    case "proof": {
      // Link it to the first paid payment that has no proof yet, like the "Missing proof" list.
      const missing = missingProof(s)[0];
      const file: DemoFile = { id: `f${s.seq}`, kind: a.kind, paymentId: missing?.id };
      return {
        ...s,
        seq: s.seq + 1,
        files: [file, ...s.files],
        activity: log(s, missing ? `You added ${a.kind === "bank" ? "a bank slip" : "a receipt"} for ${missing.title}` : "You added a receipt"),
      };
    }
    case "moveFromCushion": {
      const cat = demoCategories(s).find((c) => c.key === a.categoryKey);
      if (!cat || cat.overCents <= 0) return s;
      const cushion = demoCategories(s).find((c) => c.key === "buffer");
      const amount = Math.min(cat.overCents, cushion?.plannedCents ?? 0);
      if (amount <= 0) return s;
      return {
        ...s,
        moved: { ...s.moved, [a.categoryKey]: (s.moved[a.categoryKey] ?? 0) + amount, buffer: (s.moved.buffer ?? 0) - amount },
        activity: log(s, `You moved ${formatLKR(amount)} from the safety cushion to ${cat.name}`),
      };
    }
    case "invite": {
      const name = a.name.trim();
      if (!name) return s;
      return { ...s, people: [...s.people, { name, who: "Invite sent", role: a.role, pending: true }], activity: log(s, `You invited ${name}`) };
    }
    case "email":
      return { ...s, emails: { ...s.emails, [a.kind]: !s.emails[a.kind] } };
    case "reset":
      return initialDemo();
  }
}

/* ---------- What the screens show ---------- */

export function demoCategories(s: DemoState) {
  return buildCategories(s.style, s.totalCents).map((c) => {
    const plannedCents = c.plannedCents + (s.moved[c.key] ?? 0);
    const bookedCents = s.payments.filter((p) => p.categoryKey === c.key).reduce((t, p) => t + p.amountCents, 0);
    const paidCents = s.payments.filter((p) => p.categoryKey === c.key && p.paid).reduce((t, p) => t + p.amountCents, 0);
    return { ...c, plannedCents, bookedCents, paidCents, overCents: Math.max(0, bookedCents - plannedCents) };
  });
}

export function demoTotals(s: DemoState) {
  const paidCents = s.payments.filter((p) => p.paid).reduce((t, p) => t + p.amountCents, 0);
  return { paidCents, leftCents: s.totalCents - paidCents, pctPaid: s.totalCents ? Math.round((paidCents / s.totalCents) * 100) : 0 };
}

/** The first category booked over its plan (the cushion itself never counts). */
export function demoOverPlan(s: DemoState) {
  return demoCategories(s).find((c) => c.key !== "buffer" && c.overCents > 0) ?? null;
}

export function demoUpNext(s: DemoState, n = 3) {
  return s.payments
    .filter((p) => !p.paid)
    .map((p) => ({ ...p, day: s.snoozed.includes(p.id) && p.day < 10 ? p.day + 3 : p.day }))
    .sort((a, b) => a.day - b.day)
    .slice(0, n);
}

export function missingProof(s: DemoState) {
  const linked = new Set(s.files.map((f) => f.paymentId).filter(Boolean));
  return s.payments.filter((p) => p.paid && !linked.has(p.id)).sort((a, b) => b.day - a.day);
}

/** Share of what's been paid, per side. Whole percentages that add up to 100. */
export function demoPayerSplit(s: DemoState) {
  const paid = s.payments.filter((p) => p.paid);
  const total = paid.reduce((t, p) => t + p.amountCents, 0);
  const rows = PAYERS.map((p) => ({ ...p, cents: paid.filter((x) => x.payer === p.key).reduce((t, x) => t + x.amountCents, 0) }));
  if (!total) return rows.map((r) => ({ ...r, pct: 0 }));
  const pcts = rows.map((r) => Math.floor((r.cents / total) * 100));
  // Hand the rounding leftovers to the biggest shares, so the bar always fills.
  let left = 100 - pcts.reduce((a, b) => a + b, 0);
  for (const i of rows.map((_, i) => i).sort((a, b) => rows[b].cents - rows[a].cents)) {
    if (left <= 0) break;
    if (rows[i].cents) {
      pcts[i]++;
      left--;
    }
  }
  return rows.map((r, i) => ({ ...r, pct: pcts[i] }));
}

export function demoEventTotals(s: DemoState) {
  return EVENTS.map((e) => {
    const list = s.payments.filter((p) => p.event === e.key);
    return { ...e, bookedCents: list.reduce((t, p) => t + p.amountCents, 0), count: list.length };
  });
}

export function demoVendors(s: DemoState) {
  const names = [...new Set(s.payments.map((p) => p.vendor).filter((v): v is string => Boolean(v)))];
  return names.map((name) => {
    const schedule = s.payments.filter((p) => p.vendor === name).sort((a, b) => a.day - b.day);
    const contractCents = schedule.reduce((t, p) => t + p.amountCents, 0);
    const paidCents = schedule.filter((p) => p.paid).reduce((t, p) => t + p.amountCents, 0);
    return { name, categoryKey: schedule[0].categoryKey, schedule, contractCents, paidCents };
  });
}
