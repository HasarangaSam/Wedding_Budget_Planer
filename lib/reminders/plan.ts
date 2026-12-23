/**
 * The reminder planner: decides which email each person gets today. Pure (no database, no clock),
 * so every rule is unit tested with fixed dates. See docs/04-tech/04-email-reminders.md §4.
 *
 * One email per person per wedding per day at most. Everything due that day is merged into it.
 * On Sundays that email also carries the week ahead (the weekly digest, D16).
 */
import { formatDate } from "@/lib/dates";
import { formatLKR } from "@/lib/money";
import type { Role } from "@/lib/models/member";

const DAY = 24 * 60 * 60 * 1000;
/** Days late when we nudge again: 1, 3, then weekly up to about 5 weeks. */
export const OVERDUE_DAYS = [1, 3, 10, 17, 24, 31];
/** Days before the wedding that get a milestone note. */
export const MILESTONES = [180, 100, 30, 7];
/** Paid payments without proof get one nudge, 3 to 30 days after they were paid. */
export const PROOF_AFTER_DAYS = 3;
export const PROOF_WINDOW_DAYS = 30;

export type ReminderPrefs = { payments: boolean; digest: boolean; budgetAlerts: boolean; milestones: boolean; missingProof: boolean };

export type WeddingLite = { id: string; names: string; weddingDate: Date; totalBudgetCents: number; reminderOffsets: number[] };
export type PaymentLite = {
  id: string;
  weddingId: string;
  categoryId: string;
  /** Vendor name, or the category name when there's no vendor. */
  title: string;
  label: string;
  amountCents: number;
  status: "planned" | "paid";
  dueDate?: Date | null;
  paidAt?: Date | null;
  snoozedUntil?: Date | null;
  remindersOff?: boolean;
  attachmentCount: number;
};
export type CategoryLite = { id: string; weddingId: string; key: string; name: string; plannedCents: number };
export type MemberLite = {
  userId: string;
  weddingId: string;
  role: Role;
  email: string;
  firstName: string;
  prefs: ReminderPrefs;
  unsubscribedAll: boolean;
};

export type PaymentItem = {
  kind: "payment";
  when: "soon" | "today" | "late";
  /** Days until due: positive = coming up, 0 = today, negative = late. */
  days: number;
  paymentId: string;
  title: string;
  label: string;
  amountCents: number;
  dueDate: Date;
  key: string;
};
export type ProofItem = { kind: "proof"; paymentId: string; title: string; label: string; amountCents: number; paidAt: Date; key: string };
export type OverItem = { kind: "over"; categoryId: string; name: string; overCents: number; key: string };
export type MilestoneItem = { kind: "milestone"; days: number; paidPct: number; key: string };
export type Item = PaymentItem | ProofItem | OverItem | MilestoneItem;

export type WeekAhead = { dueCount: number; dueCents: number; lateCount: number; paidThisWeekCents: number; missingProof: number; daysToGo: number };

export type PlannedEmail = {
  /** emailLog idempotency key: one email per person, wedding and day. */
  key: string;
  weddingId: string;
  userId: string;
  to: string;
  firstName: string;
  names: string;
  canEdit: boolean;
  /** Something is due today or late. */
  urgent: boolean;
  subject: string;
  items: Item[];
  week?: WeekAhead;
};

export type PlanInput = {
  /** Today in Asia/Colombo, as UTC midnight (lib/dates localDate()). */
  today: Date;
  weddings: WeddingLite[];
  payments: PaymentLite[];
  categories: CategoryLite[];
  members: MemberLite[];
  /** `${userId}|${itemKey}` for items already emailed (so one-off notes aren't repeated). */
  sentItems: Set<string>;
};

const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Which payment nudge (if any) a planned payment gets today. */
export function paymentNudge(p: PaymentLite, today: Date, offsets: number[]): Pick<PaymentItem, "when" | "days" | "key"> | null {
  if (p.status !== "planned" || !p.dueDate || p.remindersOff) return null;
  if (p.snoozedUntil && p.snoozedUntil.getTime() > today.getTime()) return null;
  const days = daysBetween(today, p.dueDate);
  if (days > 0 && offsets.includes(days)) return { when: "soon", days, key: `pay/${p.id}/m${days}` };
  if (days === 0) return { when: "today", days, key: `pay/${p.id}/d0` };
  if (days < 0 && OVERDUE_DAYS.includes(-days)) return { when: "late", days, key: `pay/${p.id}/p${-days}` };
  return null;
}

/** The subject line: leads with the amount and who it's for. */
export function subjectFor(items: Item[], week?: WeekAhead): string {
  const pays = items.filter((i): i is PaymentItem => i.kind === "payment");
  if (pays.length === 1) {
    const p = pays[0];
    const amount = formatLKR(p.amountCents);
    if (p.when === "today") return `Today: ${amount} to ${p.title} is due`;
    if (p.when === "late") return `Did you pay ${p.title}? ${amount} was due ${formatDate(p.dueDate)}`;
    return `${amount} to ${p.title} is due ${p.days === 1 ? "tomorrow" : `in ${p.days} days`}`;
  }
  if (pays.length > 1) {
    const late = pays.filter((p) => p.when !== "soon").length;
    const total = formatLKR(pays.reduce((s, p) => s + p.amountCents, 0));
    return late ? `${plural(pays.length, "payment")} need you now · ${total}` : `${plural(pays.length, "payment")} coming up · ${total}`;
  }
  const over = items.find((i): i is OverItem => i.kind === "over");
  if (over) return `${over.name} is ${formatLKR(over.overCents)} over plan`;
  const milestone = items.find((i): i is MilestoneItem => i.kind === "milestone");
  if (milestone) return `${milestone.days} days to go! You've paid ${milestone.paidPct}% of your budget`;
  const proofs = items.filter((i): i is ProofItem => i.kind === "proof");
  if (proofs.length === 1) return `Add the receipt for ${proofs[0].title}`;
  if (proofs.length > 1) return `${proofs.length} payments need their receipts`;
  if (week) {
    return week.dueCount
      ? `Your week ahead: ${plural(week.dueCount, "payment")}, ${formatLKR(week.dueCents)}`
      : "Your week ahead: nothing due";
  }
  return "Your wedding budget";
}

export function plan(input: PlanInput): PlannedEmail[] {
  const { today } = input;
  const isSunday = today.getUTCDay() === 0;
  const month = ymd(today).slice(0, 7);
  const out: PlannedEmail[] = [];

  for (const w of input.weddings) {
    const payments = input.payments.filter((p) => p.weddingId === w.id);
    const categories = input.categories.filter((c) => c.weddingId === w.id);
    const daysToGo = daysBetween(today, w.weddingDate);
    const paidCents = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amountCents, 0);

    // What the wedding has today, before deciding per person.
    const nudges: PaymentItem[] = [];
    for (const p of payments) {
      const n = paymentNudge(p, today, w.reminderOffsets);
      if (n) nudges.push({ kind: "payment", ...n, paymentId: p.id, title: p.title, label: p.label, amountCents: p.amountCents, dueDate: p.dueDate! });
    }
    nudges.sort((a, b) => a.days - b.days);

    const proofs: ProofItem[] = payments
      .filter((p) => p.status === "paid" && p.paidAt && !p.attachmentCount)
      .filter((p) => {
        const ago = daysBetween(p.paidAt!, today);
        return ago >= PROOF_AFTER_DAYS && ago <= PROOF_WINDOW_DAYS;
      })
      .map((p) => ({ kind: "proof", paymentId: p.id, title: p.title, label: p.label, amountCents: p.amountCents, paidAt: p.paidAt!, key: `proof/${p.id}` }));

    const overs: OverItem[] = [];
    for (const c of categories) {
      if (c.key === "buffer") continue; // the safety cushion is meant to be spent from
      const booked = payments.filter((p) => p.categoryId === c.id).reduce((s, p) => s + p.amountCents, 0);
      if (booked > c.plannedCents) overs.push({ kind: "over", categoryId: c.id, name: c.name, overCents: booked - c.plannedCents, key: `over/${c.id}/${month}` });
    }

    const milestone: MilestoneItem | null = MILESTONES.includes(daysToGo)
      ? { kind: "milestone", days: daysToGo, paidPct: w.totalBudgetCents ? Math.round((paidCents / w.totalBudgetCents) * 100) : 0, key: `m${daysToGo}/${w.id}` }
      : null;

    const week: WeekAhead | undefined = isSunday
      ? {
          dueCount: payments.filter((p) => p.status === "planned" && p.dueDate && daysBetween(today, p.dueDate) >= 0 && daysBetween(today, p.dueDate) <= 7).length,
          dueCents: payments
            .filter((p) => p.status === "planned" && p.dueDate && daysBetween(today, p.dueDate) >= 0 && daysBetween(today, p.dueDate) <= 7)
            .reduce((s, p) => s + p.amountCents, 0),
          lateCount: payments.filter((p) => p.status === "planned" && p.dueDate && daysBetween(today, p.dueDate) < 0).length,
          paidThisWeekCents: payments
            .filter((p) => p.status === "paid" && p.paidAt && daysBetween(p.paidAt, today) >= 0 && daysBetween(p.paidAt, today) < 7)
            .reduce((s, p) => s + p.amountCents, 0),
          missingProof: payments.filter((p) => p.status === "paid" && !p.attachmentCount).length,
          daysToGo,
        }
      : undefined;

    for (const m of input.members.filter((x) => x.weddingId === w.id)) {
      if (m.unsubscribedAll || !m.email) continue;
      const editor = m.role !== "viewer";
      const fresh = (i: Item) => !input.sentItems.has(`${m.userId}|${i.key}`);
      const items: Item[] = [];
      // Viewers can't mark anything paid, so they only get milestones and the week ahead.
      if (editor && m.prefs.payments) items.push(...nudges.filter(fresh));
      if (editor && m.prefs.budgetAlerts) items.push(...overs.filter(fresh));
      if (milestone && m.prefs.milestones && fresh(milestone)) items.push(milestone);
      if (editor && m.prefs.missingProof) items.push(...proofs.filter(fresh));
      const myWeek = week && m.prefs.digest ? week : undefined;
      if (!items.length && !myWeek) continue;

      out.push({
        key: `daily/${w.id}/${m.userId}/${ymd(today)}`,
        weddingId: w.id,
        userId: m.userId,
        to: m.email,
        firstName: m.firstName,
        names: w.names,
        canEdit: editor,
        urgent: items.some((i) => i.kind === "payment" && i.when !== "soon"),
        subject: subjectFor(items, myWeek),
        items,
        week: myWeek,
      });
    }
  }
  return out;
}
