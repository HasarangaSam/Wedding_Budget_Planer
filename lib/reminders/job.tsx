import "server-only";
import { ObjectId } from "mongodb";
import DailyReminder, { type DailyPayment } from "@/emails/DailyReminder";
import { connectDb } from "@/lib/db";
import { addDays, formatDate, localDate } from "@/lib/dates";
import { appUrl, deliver } from "@/lib/email/deliver";
import { formatLKR } from "@/lib/money";
import { Category, EmailLog, Member, Payment, Vendor, Wedding } from "@/lib/models";
import { authDb } from "@/lib/mongo-client";
import { plan, type PaymentItem, type PlannedEmail, type ProofItem, type OverItem, type MilestoneItem } from "@/lib/reminders/plan";
import { ACTION_TTL_SECONDS, signToken } from "@/lib/reminders/tokens";

export type JobReport = { day: string; weddings: number; planned: number; sent: number; skipped: number; failed: number; ms: number };

function secret() {
  const s = process.env.EMAIL_ACTION_SECRET;
  if (!s) throw new Error("EMAIL_ACTION_SECRET is not set.");
  return s;
}

/** "Due 30 Dec 2026 · in 7 days", "Due today", "Was due 20 Dec 2026 · 3 days late" */
function whenText(i: PaymentItem) {
  if (i.when === "today") return "Due today";
  if (i.when === "late") return `Was due ${formatDate(i.dueDate)} · ${-i.days === 1 ? "1 day" : `${-i.days} days`} late`;
  return `Due ${formatDate(i.dueDate)} · ${i.days === 1 ? "tomorrow" : `in ${i.days} days`}`;
}

/** Turn a planned email into the template's props, with signed links for this person. */
function emailFor(e: PlannedEmail, now: Date) {
  const base = appUrl();
  const w = `${base}/w/${e.weddingId}`;
  const exp = Math.floor(now.getTime() / 1000) + ACTION_TTL_SECONDS;
  const link = (path: string, t: Parameters<typeof signToken>[0]) => `${base}${path}?t=${signToken(t, secret())}`;
  const payments: DailyPayment[] = e.items
    .filter((i): i is PaymentItem => i.kind === "payment")
    .map((i) => ({
      title: i.title,
      label: i.label,
      amount: formatLKR(i.amountCents),
      when: whenText(i),
      late: i.when === "late",
      paidUrl: e.canEdit ? link("/email/action", { a: "paid", p: i.paymentId, u: e.userId, w: e.weddingId, exp }) : undefined,
      snoozeUrl: e.canEdit ? link("/email/action", { a: "snooze", p: i.paymentId, u: e.userId, w: e.weddingId, exp }) : undefined,
    }));
  const proofs = e.items.filter((i): i is ProofItem => i.kind === "proof");
  const milestone = e.items.find((i): i is MilestoneItem => i.kind === "milestone");
  const unsubAll = link("/email/unsubscribe", { a: "unsub", u: e.userId, w: e.weddingId, t: "all" });
  return {
    element: (
      <DailyReminder
        appUrl={base}
        firstName={e.firstName}
        names={e.names}
        preview={e.subject}
        payments={payments}
        overs={e.items.filter((i): i is OverItem => i.kind === "over").map((o) => ({ name: o.name, over: formatLKR(o.overCents) }))}
        milestone={milestone && { days: milestone.days, paidPct: milestone.paidPct }}
        proofs={proofs.length ? { count: proofs.length, first: proofs[0].title, url: `${w}/receipts` } : undefined}
        week={
          e.week && {
            dueCount: e.week.dueCount,
            due: formatLKR(e.week.dueCents),
            lateCount: e.week.lateCount,
            paidThisWeek: formatLKR(e.week.paidThisWeekCents),
            missingProof: e.week.missingProof,
            daysToGo: e.week.daysToGo,
          }
        }
        openUrl={payments.length ? `${w}/payments` : w}
        budgetUrl={`${w}/budget`}
        footer={{
          settingsUrl: `${w}/settings#reminders`,
          unsubPaymentsUrl: e.canEdit ? link("/email/unsubscribe", { a: "unsub", u: e.userId, w: e.weddingId, t: "payments" }) : undefined,
          unsubAllUrl: unsubAll,
        }}
      />
    ),
    // One-click unsubscribe (RFC 8058): mail apps POST to this URL.
    headers: {
      "List-Unsubscribe": `<${unsubAll.replace("/email/unsubscribe", "/api/email/unsubscribe")}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/** The daily job (Vercel Cron, 02:00 UTC = 07:30 in Colombo). Safe to run twice: the ledger blocks repeats. */
export async function runReminderJob(now = new Date()): Promise<JobReport> {
  const started = Date.now();
  await connectDb();
  const today = localDate(now);
  const weddings = await Wedding.find({ archivedAt: null }).lean();
  const ids = weddings.map((w) => w._id);
  const [members, payments, categories, vendors] = await Promise.all([
    Member.find({ weddingId: { $in: ids } }).lean(),
    Payment.find({ weddingId: { $in: ids }, deletedAt: null }).lean(),
    Category.find({ weddingId: { $in: ids } }).lean(),
    Vendor.find({ weddingId: { $in: ids }, deletedAt: null }).select("name").lean(),
  ]);
  const userIds = [...new Set(members.map((m) => m.userId))];
  const users = await authDb()
    .collection("user")
    .find({ _id: { $in: userIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id)) } })
    .project<{ _id: ObjectId; email: string; firstName?: string }>({ email: 1, firstName: 1 })
    .toArray();
  const userById = new Map(users.map((u) => [String(u._id), u]));
  const vendorName = new Map(vendors.map((v) => [String(v._id), v.name]));
  const categoryName = new Map(categories.map((c) => [String(c._id), c.name]));

  // Items already emailed (sent, or queued and maybe sent) in the last ~13 months.
  const sentRows = await EmailLog.find({ userId: { $in: userIds }, status: { $in: ["sent", "queued"] }, items: { $exists: true }, createdAt: { $gte: addDays(today, -400) } })
    .select("userId items")
    .lean();
  const sentItems = new Set(sentRows.flatMap((r) => (r.items ?? []).map((k) => `${r.userId}|${k}`)));

  const planned = plan({
    today,
    weddings: weddings.map((w) => ({
      id: String(w._id),
      names: `${w.coupleNames.partnerA} & ${w.coupleNames.partnerB}`,
      weddingDate: w.weddingDate,
      totalBudgetCents: w.totalBudgetCents,
      reminderOffsets: w.reminderOffsets?.length ? w.reminderOffsets : [7, 1],
    })),
    payments: payments.map((p) => ({
      id: String(p._id),
      weddingId: String(p.weddingId),
      categoryId: String(p.categoryId),
      title: (p.vendorId && vendorName.get(String(p.vendorId))) || categoryName.get(String(p.categoryId)) || "Payment",
      label: p.label,
      amountCents: p.amountCents,
      status: p.status as "planned" | "paid",
      dueDate: p.dueDate,
      paidAt: p.paidAt,
      snoozedUntil: p.snoozedUntil,
      remindersOff: p.remindersOff ?? false,
      attachmentCount: p.attachmentCount ?? 0,
    })),
    categories: categories.map((c) => ({ id: String(c._id), weddingId: String(c.weddingId), key: c.key, name: c.name, plannedCents: c.plannedCents })),
    members: members.flatMap((m) => {
      const u = userById.get(m.userId);
      if (!u) return [];
      const r: Partial<Record<"payments" | "digest" | "budgetAlerts" | "milestones" | "missingProof", boolean | null>> = m.reminders ?? {};
      return [
        {
          userId: m.userId,
          weddingId: String(m.weddingId),
          role: m.role,
          email: u.email,
          firstName: u.firstName || m.displayName,
          unsubscribedAll: Boolean(m.unsubscribedAllAt),
          prefs: {
            payments: r.payments !== false,
            digest: r.digest !== false,
            budgetAlerts: r.budgetAlerts !== false,
            milestones: r.milestones !== false,
            missingProof: r.missingProof !== false,
          },
        },
      ];
    }),
    sentItems,
  });

  const report: JobReport = { day: today.toISOString().slice(0, 10), weddings: weddings.length, planned: planned.length, sent: 0, skipped: 0, failed: 0, ms: 0 };
  // One at a time: Gmail reuses the connection and a wedding sends only a handful.
  for (const e of planned) {
    const { element, headers } = emailFor(e, now);
    const outcome = await deliver({
      key: e.key,
      type: "daily",
      to: e.to,
      subject: e.subject,
      email: element,
      weddingId: e.weddingId,
      userId: e.userId,
      items: e.items.map((i) => i.key),
      headers,
    });
    report[outcome] += 1;
  }
  report.ms = Date.now() - started;
  return report;
}
