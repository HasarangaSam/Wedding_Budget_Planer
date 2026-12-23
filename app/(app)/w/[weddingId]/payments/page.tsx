import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentRow } from "@/components/app/PaymentRow";
import type { PlainPayment } from "@/lib/budget";
import { getBudgetData } from "@/lib/data/budget";
import { localDate } from "@/lib/dates";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";
import { calendarCells, groupPaid, groupTimeline, monthKey, monthTitle, parseMonth, paymentTiles, shortAmount } from "@/lib/timeline";

export const metadata: Metadata = { title: "Payments" };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function PaymentsPage(props: PageProps<"/w/[weddingId]/payments">) {
  const { weddingId } = await props.params;
  const { view, month } = await props.searchParams;
  const { member } = await requireMember(weddingId);
  const data = await getBudgetData(weddingId);
  if (!data) notFound();
  const editor = canEdit(member.role);
  const base = `/w/${weddingId}/payments`;
  const isCal = view === "calendar";

  const payerLabel = new Map(data.wedding.payers.map((p) => [p.key, p.label]));
  payerLabel.set("shared", "Shared");
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  const titleOf = (p: PlainPayment) => p.vendorName ?? categoryName.get(p.categoryId) ?? "Payment";
  const row = (p: PlainPayment) => (
    <PaymentRow key={p.id} p={p} title={titleOf(p)} payer={payerLabel.get(p.payerKey) ?? p.payerKey} weddingId={weddingId} canEdit={editor} />
  );

  const missing = data.payments.filter((p) => p.status === "paid" && !p.attachmentCount).length;
  const tiles = paymentTiles(data.payments, missing);
  const tile = "flex min-w-0 flex-col gap-0.5 rounded-[20px] px-4 py-3";
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[34px] leading-tight sm:text-[40px]">Payments</h1>
          <span className="text-[15px] text-muted-ink">Every advance and balance, in order. We email you before each one.</span>
        </div>
        <nav aria-label="View" className="flex gap-1 rounded-full bg-white p-1 shadow-gold">
          {[
            { label: "Timeline", href: base, on: !isCal },
            { label: "Calendar", href: `${base}?view=calendar`, on: isCal },
          ].map((t) => (
            <Link
              key={t.label}
              href={t.href}
              aria-current={t.on ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold ${t.on ? "bg-kandyan-red text-white" : "text-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
        {tiles.late.count > 0 && (
          <div className={`${tile} bg-amber-soft text-amber-ink`}>
            <span className="text-xs font-bold">Late</span>
            <b className="font-display text-xl font-bold text-ink num">{formatLKR(tiles.late.cents)}</b>
            <span className="text-xs">
              {plural(tiles.late.count, "payment")}, {tiles.late.oldestDays} {tiles.late.oldestDays === 1 ? "day" : "days"} late
            </span>
          </div>
        )}
        <div className={`${tile} border border-gold-line bg-white`}>
          <span className="text-xs font-bold text-muted-ink">Next 30 days</span>
          <b className="font-display text-xl font-bold num">{formatLKR(tiles.next30.cents)}</b>
          <span className="text-xs text-muted-ink">{plural(tiles.next30.count, "payment")}</span>
        </div>
        <div className={`${tile} bg-gold-soft`}>
          <span className="text-xs font-bold text-gold-ink">Still to pay</span>
          <b className="font-display text-xl font-bold num">{formatLKR(tiles.stillToPay.cents)}</b>
          <span className="text-xs text-gold-ink">{plural(tiles.stillToPay.count, "payment")} scheduled</span>
        </div>
        {tiles.missingProof > 0 && (
          <Link href={`/w/${weddingId}/receipts`} className={`${tile} border-2 border-dashed border-gold-deep bg-white`}>
            <span className="text-xs font-bold text-muted-ink">Missing proof</span>
            <b className="font-display text-xl font-bold">{plural(tiles.missingProof, "payment")}</b>
            <span className="text-xs font-bold text-kandyan-red">Add receipts →</span>
          </Link>
        )}
        <div className={`${tile} bg-green-soft`}>
          <span className="text-xs font-bold text-green-ink">Paid so far</span>
          <b className="font-display text-xl font-bold num">{formatLKR(tiles.paid.cents)}</b>
          <span className="text-xs text-green-ink">{plural(tiles.paid.count, "payment")}</span>
        </div>
      </div>

      {isCal ? renderCalendar() : renderTimeline()}
    </>
  );

  function renderTimeline() {
    const t = groupTimeline(data!.payments);
    const paid = groupPaid(data!.payments);
    const section = "flex flex-col gap-2.5";
    return (
      <div className="flex flex-col gap-6">
        {t.late.length === 0 && t.months.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-card border border-gold-line bg-white px-5 py-8 text-center shadow-gold">
            <Image src="/images/mate-till.webp" alt="" width={112} height={140} className="mate h-[140px] w-auto" />
            <h2 className="font-display text-2xl font-bold">{paid.length ? "Nothing left to pay" : "No payments yet"}</h2>
            <p className="max-w-[420px] text-muted-ink">Add a vendor with a payment plan, or a &quot;Due later&quot; expense, and it shows here with its reminders.</p>
          </div>
        )}
        {t.late.length > 0 && (
          <section className={section} aria-label="Late">
            <h2 className="font-display text-[22px] font-bold text-amber-ink">Late</h2>
            <ul className="stagger flex flex-col gap-2.5">{t.late.map(row)}</ul>
          </section>
        )}
        {t.months.map((m) => (
          <section key={m.key} className={section} aria-label={m.title}>
            <h2 className="font-display text-[22px] font-bold text-kandyan-red">{m.title}</h2>
            <ul className="stagger flex flex-col gap-2.5">{m.items.map(row)}</ul>
          </section>
        ))}
        {paid.length > 0 && (
          <details className="group rounded-card border border-gold-line bg-white p-4 shadow-gold sm:p-5">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display text-[22px] font-bold text-green-ink">
              Already paid ({tiles.paid.count})
              <span className="font-sans text-sm text-muted-ink group-open:hidden">Show</span>
              <span className="hidden font-sans text-sm text-muted-ink group-open:inline">Hide</span>
            </summary>
            <div className="mt-3 flex flex-col gap-5">
              {paid.map((m) => (
                <section key={m.key} className={section} aria-label={`Paid in ${m.title}`}>
                  <h3 className="text-sm font-extrabold text-muted-ink">{m.title}</h3>
                  <ul className="stagger flex flex-col gap-2.5">{m.items.map(row)}</ul>
                </section>
              ))}
            </div>
          </details>
        )}
      </div>
    );
  }

  function renderCalendar() {
    const { year, month: m } = parseMonth(month);
    const cells = calendarCells(year, m);
    const today = localDate();
    const inMonth = (d?: Date) => d && d.getUTCFullYear() === year && d.getUTCMonth() === m;
    const items = data!.payments
      .filter((p) => inMonth(p.status === "paid" ? p.paidAt : p.dueDate))
      .sort((a, b) => (a.paidAt ?? a.dueDate)!.getTime() - (b.paidAt ?? b.dueDate)!.getTime());
    const onDay = (d: number) => items.filter((p) => (p.paidAt ?? p.dueDate)!.getUTCDate() === d);
    const isToday = (d: number) => today.getUTCFullYear() === year && today.getUTCMonth() === m && today.getUTCDate() === d;
    const navBtn = "inline-flex size-11 items-center justify-center rounded-full border-2 border-gold-line-strong bg-white text-kandyan-red";
    return (
      <div className="flex flex-col gap-4">
        <section aria-label={monthTitle(year, m)} className="flex flex-col gap-3 rounded-card border border-gold-line bg-white p-3 shadow-gold sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <Link href={`${base}?view=calendar&month=${monthKey(year, m - 1)}`} aria-label="Previous month" className={navBtn} scroll={false}>
              ‹
            </Link>
            <h2 className="font-display text-[22px] font-bold text-kandyan-red">{monthTitle(year, m)}</h2>
            <Link href={`${base}?view=calendar&month=${monthKey(year, m + 1)}`} aria-label="Next month" className={navBtn} scroll={false}>
              ›
            </Link>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-extrabold text-muted-ink sm:gap-1.5 sm:text-xs" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const list = onDay(d);
              const late = list.some((p) => p.status === "planned" && p.dueDate! < today);
              return (
                <div
                  key={i}
                  className={`flex min-h-[52px] min-w-0 flex-col gap-0.5 rounded-xl p-1 sm:min-h-[86px] sm:p-1.5 ${
                    list.length ? (late ? "bg-amber-soft" : "bg-sandal") : "bg-ivory"
                  } ${isToday(d) ? "ring-2 ring-kandyan-red" : ""}`}
                >
                  <span className={`text-xs font-bold ${isToday(d) ? "text-kandyan-red" : "text-ink"}`}>{d}</span>
                  {list.slice(0, 2).map((p) => (
                    <span
                      key={p.id}
                      title={`${titleOf(p)} · ${formatLKR(p.amountCents)}`}
                      className={`hidden truncate rounded-md px-1 text-[10px] font-bold sm:block ${p.status === "paid" ? "bg-green-soft text-green-ink" : "bg-white text-ink"}`}
                    >
                      {p.status === "paid" ? "✓ " : ""}
                      {titleOf(p).split(" ")[0]} {shortAmount(p.amountCents)}
                    </span>
                  ))}
                  {list.length > 0 && (
                    <span className="mx-auto mt-auto size-2 rounded-full bg-kandyan-red sm:hidden" aria-label={`${list.length} payments`} />
                  )}
                  {list.length > 2 && <span className="hidden text-[10px] font-bold text-muted-ink sm:block">+{list.length - 2} more</span>}
                </div>
              );
            })}
          </div>
        </section>
        <section aria-label={`Payments in ${monthTitle(year, m)}`} className="flex flex-col gap-2.5">
          <h2 className="font-display text-[22px] font-bold text-ink">In {monthTitle(year, m)}</h2>
          {items.length ? (
            <ul className="stagger flex flex-col gap-2.5">{items.map(row)}</ul>
          ) : (
            <p className="text-muted-ink">No payments this month.</p>
          )}
        </section>
      </div>
    );
  }
}
