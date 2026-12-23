import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BudgetRing } from "@/components/money/BudgetRing";
import { UpNext, type UpNextItem } from "@/components/app/UpNext";
import { budgetTotals, categorySummaries, milestones, payerTotals, upNext } from "@/lib/budget";
import { activityHref, activityText, whenAgo } from "@/lib/activity-text";
import { getRecentActivity } from "@/lib/data/activity";
import { getBudgetData } from "@/lib/data/budget";
import { daysUntil, formatDate, monthShort, relativeDue } from "@/lib/dates";
import { formatLKR, toLakhs } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";

export const metadata: Metadata = { title: "Home" };

const PAYER_COLORS: Record<string, string> = {
  "kandyan-red": "bg-kandyan-red",
  "antique-gold": "bg-antique-gold",
  charcoal: "bg-charcoal",
  "betel-green": "bg-betel-green",
};
const payerColor = (color: string | undefined, i: number) =>
  PAYER_COLORS[color ?? ""] ?? ["bg-kandyan-red", "bg-antique-gold", "bg-charcoal"][i % 3];

const card = "min-w-0 rounded-[28px] border border-gold-line bg-white p-6 shadow-gold";

export default async function HomePage(props: PageProps<"/w/[weddingId]">) {
  const { weddingId } = await props.params;
  const { member } = await requireMember(weddingId);
  const [data, activity] = await Promise.all([getBudgetData(weddingId), getRecentActivity(weddingId)]);
  if (!data) notFound();
  const { wedding, categories, payments, events } = data;
  const editor = canEdit(member.role);

  const days = daysUntil(wedding.weddingDate);
  const totals = budgetTotals(wedding.totalBudgetCents, payments);
  const summaries = categorySummaries(categories, payments);
  const over = summaries.find((c) => c.state === "over");
  const payersSplit = payerTotals(payments, wedding.payers);
  const anyMoney = payments.length > 0;
  const miles = milestones({ weddingDate: wedding.weddingDate, poruwaTime: wedding.poruwaTime, summaries });
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const next: UpNextItem[] = upNext(payments).map((p) => ({
    id: p.id,
    title: p.vendorName ?? categoryName.get(p.categoryId) ?? "Payment",
    label: p.label,
    amountText: formatLKR(p.amountCents),
    mon: monthShort(p.dueDate!),
    day: String(p.dueDate!.getUTCDate()).padStart(2, "0"),
    state: p.state,
    when: relativeDue(p.dueDate!),
  }));
  const eventTotals = new Map<string, number>();
  for (const p of payments) if (p.eventId) eventTotals.set(p.eventId, (eventTotals.get(p.eventId) ?? 0) + p.amountCents);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[34px] leading-tight sm:text-[40px]">
            Ayubowan, {wedding.partnerA} &amp; {wedding.partnerB}!
          </h1>
          <span className="text-[15px] text-muted-ink">Here&apos;s your wedding budget today.</span>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-kandyan-red px-[18px] py-2.5 text-[15px] font-bold text-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="stroke-antique-gold" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
          {days > 0 ? `${days} days to go` : days === 0 ? "It's today!" : "Married!"} · {formatDate(wedding.weddingDate)}
        </span>
      </div>

      {!anyMoney && editor && (
        <section aria-label="Getting started" className="flex flex-wrap items-center gap-5 rounded-[28px] border-2 border-dashed border-gold-line-strong bg-gold-soft/50 p-5 sm:p-6">
          <Image src="/images/mate-start.webp" alt="" width={120} height={120} className="mate size-[100px] flex-none sm:size-[120px]" loading="eager" />
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2">
            <h2 className="font-display text-[26px] leading-tight font-bold text-kandyan-red">Let&apos;s add your first expense</h2>
            <p className="text-[15px] leading-relaxed text-muted-ink">
              Start with something already paid, like the astrologer or the hotel advance. Or add a vendor with their advance and balance, and
              we&apos;ll remind you before each one.
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              <Link href={`/w/${weddingId}/add`} className="inline-flex min-h-12 items-center rounded-full bg-kandyan-red px-6 font-bold text-white no-underline">
                Add an expense
              </Link>
              <Link href={`/w/${weddingId}/vendors/new`} className="inline-flex min-h-12 items-center rounded-full border-2 border-kandyan-red px-5 font-bold text-kandyan-red no-underline">
                Add a vendor
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-stretch gap-5">
        <section aria-label="Budget overview" className={`${card} flex flex-[1_1_340px] flex-col gap-[18px]`}>
          <div className="flex flex-wrap items-center gap-5">
            <BudgetRing pct={totals.pctPaid} />
            <div className="flex min-w-0 flex-[1_1_140px] flex-col gap-2.5">
              <div className="flex flex-col">
                <span className="text-[13px] font-bold text-betel-green">Paid</span>
                <span className="font-display text-[26px] font-bold num">{formatLKR(totals.paidCents)}</span>
              </div>
              <div className="flex flex-col">
                <span className={`text-[13px] font-bold ${totals.leftCents < 0 ? "text-amber-ink" : "text-muted-ink"}`}>
                  {totals.leftCents < 0 ? "Over budget by" : "Left to pay"}
                </span>
                <span className="font-display text-[20px] font-bold num">{formatLKR(Math.abs(totals.leftCents))}</span>
              </div>
              <span className="text-[13px] text-muted-ink">
                of {formatLKR(wedding.totalBudgetCents)}
                {toLakhs(wedding.totalBudgetCents) && ` (${toLakhs(wedding.totalBudgetCents)})`}
              </span>
            </div>
          </div>
          {over && (
            <Link
              href={`/w/${weddingId}/budget/${over.id}?fix=1`}
              className="flex items-center gap-2.5 rounded-[18px] bg-amber-soft px-4 py-3 text-sm leading-snug text-amber-ink"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <span className="flex-1">
                <b>
                  {over.name} is {formatLKR(over.overCents)} over plan.
                </b>{" "}
                Tap to move it from your safety cushion.
              </span>
            </Link>
          )}
        </section>

        <section aria-label="Up next" className={`${card} flex flex-[1_1_380px] flex-col gap-3.5`}>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[22px] font-bold text-ink">Up next</h2>
            <Link href={`/w/${weddingId}/payments`} className="inline-flex min-h-11 items-center text-sm font-bold text-kandyan-red">
              All payments
            </Link>
          </div>
          <UpNext weddingId={weddingId} items={next} canEdit={editor} />
        </section>
      </div>

      <div className="flex flex-wrap gap-5">
        <section aria-label="Who's paying" className={`${card} flex flex-[1_1_340px] flex-col gap-3.5`}>
          <h2 className="font-display text-[22px] font-bold text-ink">Who&apos;s paying</h2>
          {anyMoney ? (
            <>
              <div
                role="img"
                aria-label={payersSplit.rows.map((r) => `${r.label} ${r.sharePct} percent`).join(", ")}
                className="flex h-[18px] gap-[3px] overflow-hidden rounded-full"
              >
                {payersSplit.rows
                  .filter((r) => r.sharePct > 0)
                  .map((r, i) => (
                    <span key={r.key} className={payerColor(r.color, i)} style={{ flex: r.sharePct }} />
                  ))}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2.5 text-sm">
                {payersSplit.rows.map((r, i) => (
                  <span key={r.key} className="flex items-center gap-1.5">
                    <span className={`size-3 rounded ${payerColor(r.color, i)}`} />
                    {r.label} <b>{r.sharePct}%</b>
                  </span>
                ))}
              </div>
              <span className="text-[13px] text-muted-ink">
                {payersSplit.basis === "paid" ? "Share of what's been paid so far." : "Nothing paid yet: share of what's planned."}
              </span>
            </>
          ) : (
            <p className="text-[15px] text-muted-ink">Add an expense and pick who&apos;s paying. The split shows here.</p>
          )}
        </section>

        <section aria-label="Recent activity" className={`${card} flex flex-[1_1_340px] flex-col gap-3`}>
          <h2 className="font-display text-[22px] font-bold text-ink">Recent activity</h2>
          {activity.length ? (
            <ul className="stagger flex flex-col divide-y divide-gold-line">
              {activity.map((a) => {
                const href = activityHref(weddingId, a);
                const text = activityText(a);
                return (
                  <li key={a.id} className="flex flex-col gap-0.5 py-2.5 text-sm">
                    {href ? (
                      <Link href={href} className="font-bold hover:underline">
                        {text}
                      </Link>
                    ) : (
                      <span className="font-bold">{text}</span>
                    )}
                    <span className="text-xs text-muted-ink">{whenAgo(a.at, new Date(), formatDate)}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[15px] text-muted-ink">When you or your partner add or pay something, it shows here.</p>
          )}
        </section>

        <section aria-label="Milestones" className="flex min-w-0 flex-[1_1_380px] flex-col gap-3.5 rounded-[28px] bg-sandal p-6">
          <h2 className="font-display text-[22px] font-bold">Milestones</h2>
          <div className="flex flex-wrap gap-2.5">
            {miles.done.map((m) => (
              <span key={m} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-bold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="stroke-betel-green" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                {m}
              </span>
            ))}
            {miles.next && (
              <span className="rounded-full border-2 border-dashed border-gold-deep bg-white/55 px-3.5 py-1.5 text-sm font-bold text-kandyan-red">{miles.next}</span>
            )}
            {miles.done.length === 0 && !miles.next && <span className="text-[15px] text-muted-ink">Your milestones will show here.</span>}
          </div>
        </section>
      </div>

      {events.length > 0 && (
        <section aria-label="Events" className="flex flex-col gap-3">
          <h2 className="font-display text-[22px] font-bold text-ink">Your events</h2>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
            {events.map((e) => {
              const d = daysUntil(e.date);
              const main = e.kind === "wedding";
              const amount = eventTotals.get(e.id);
              const detail = [formatDate(e.date), e.startTime && main ? `Poruwa at ${e.startTime}` : e.city].filter(Boolean).join(" · ");
              return (
                <Link
                  key={e.id}
                  href={`/w/${weddingId}/events/${e.id}`}
                  className={`lift flex flex-col gap-1.5 rounded-tile px-5 py-[18px] no-underline ${main ? "bg-kandyan-red text-white" : "border border-gold-line bg-white text-ink shadow-gold"}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <b>{e.title}</b>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${
                        d < 0 ? "bg-green-soft text-betel-green" : main ? "bg-antique-gold text-ink" : "bg-gold-soft text-gold-ink"
                      }`}
                    >
                      {d < 0 ? "Done" : d === 0 ? "Today" : `${d} days`}
                    </span>
                  </span>
                  {amount ? <span className="font-display text-2xl font-bold num">{formatLKR(amount)}</span> : null}
                  <span className={`text-[13px] ${main ? "text-white/85" : "text-muted-ink"}`}>{detail}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
