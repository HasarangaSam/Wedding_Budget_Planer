import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentRow } from "@/components/app/PaymentRow";
import type { PlainPayment } from "@/lib/budget";
import { getBudgetData } from "@/lib/data/budget";
import { daysUntil, formatDate, toInputDate } from "@/lib/dates";
import { eventTotals, to12h } from "@/lib/events";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";
import type { EventKind } from "@/lib/validation/event";
import { EventForm } from "../EventForm";
import { TagButton } from "../TagButton";

export const metadata: Metadata = { title: "Event" };

const byDate = (a: PlainPayment, b: PlainPayment) => (a.paidAt ?? a.dueDate)!.getTime() - (b.paidAt ?? b.dueDate)!.getTime();

export default async function EventPage(props: PageProps<"/w/[weddingId]/events/[eventId]">) {
  const { weddingId, eventId } = await props.params;
  const { member } = await requireMember(weddingId);
  const data = await getBudgetData(weddingId);
  const e = data?.events.find((x) => x.id === eventId);
  if (!data || !e) notFound();
  const editor = canEdit(member.role);
  const base = `/w/${weddingId}`;
  const main = e.kind === "wedding";
  const d = daysUntil(e.date);
  const t = eventTotals(data.payments).get(e.id);
  const payerLabel = new Map(data.wedding.payers.map((p) => [p.key, p.label]));
  payerLabel.set("shared", "Shared");
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  const titleOf = (p: PlainPayment) => p.vendorName ?? categoryName.get(p.categoryId) ?? "Payment";
  const tagged = data.payments.filter((p) => p.eventId === e.id).sort(byDate);
  const untagged = data.payments.filter((p) => !p.eventId).sort(byDate);
  const card = "flex min-w-0 flex-col gap-4 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold sm:p-6";

  return (
    <>
      <Link href={`${base}/events`} className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-kandyan-red">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All events
      </Link>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-5">
          <section aria-label="Event" className={`flex flex-col gap-3 rounded-[28px] p-5 sm:p-6 ${main ? "bg-kandyan-red text-white shadow-gold" : card}`}>
            <div className="flex items-start justify-between gap-3">
              <h1 className={`text-[30px] leading-tight sm:text-[36px] ${main ? "text-white" : ""}`}>{e.title}</h1>
              <span className={`flex-none rounded-full px-3 py-1 text-sm font-extrabold ${d < 0 ? "bg-green-soft text-betel-green" : main ? "bg-antique-gold text-ink" : "bg-gold-soft text-gold-ink"}`}>
                {d < 0 ? "Done" : d === 0 ? "Today" : d === 1 ? "Tomorrow" : `${d} days to go`}
              </span>
            </div>
            <span className={`text-[15px] ${main ? "text-white/85" : "text-muted-ink"}`}>
              {[formatDate(e.date), to12h(e.startTime), [e.venueName, e.city].filter(Boolean).join(", "), e.guestCount ? `${e.guestCount} guests` : null].filter(Boolean).join(" · ")}
            </span>
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <span className="font-display text-[28px] font-bold num">{formatLKR(t ? t.paidCents + t.plannedCents : 0)}</span>
              {t && (
                <span className={`self-center text-sm ${main ? "text-white/85" : "text-muted-ink"}`}>
                  {formatLKR(t.paidCents)} paid · {formatLKR(t.plannedCents)} still to pay
                </span>
              )}
            </div>
          </section>

          <section aria-label="Payments for this event" className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[22px] font-bold text-ink">Payments for this event</h2>
              {editor && (
                <Link href={`${base}/add?event=${e.id}`} className="inline-flex min-h-11 items-center rounded-full bg-kandyan-red px-4 text-sm font-extrabold text-white no-underline">
                  + Add expense
                </Link>
              )}
            </div>
            {tagged.length === 0 ? (
              <p className="rounded-[20px] bg-ivory p-4 text-[15px] text-muted-ink">Nothing tagged yet. Add an expense for this event, or tag one from the list below.</p>
            ) : (
              <ul className="stagger flex flex-col gap-2">
                {tagged.map((p) => (
                  <PaymentRow
                    key={p.id}
                    p={p}
                    title={titleOf(p)}
                    payer={payerLabel.get(p.payerKey) ?? p.payerKey}
                    weddingId={weddingId}
                    canEdit={editor}
                    extra={editor && <TagButton weddingId={weddingId} paymentId={p.id} eventId={null} label="Untag" name={`${titleOf(p)} · ${p.label}`} />}
                  />
                ))}
              </ul>
            )}
          </section>

          {editor && untagged.length > 0 && (
            <details className={`${card} group`}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-bold">
                <span>
                  Tag other payments <span className="font-normal text-muted-ink">({untagged.length} without an event)</span>
                </span>
                <span aria-hidden="true" className="text-kandyan-red transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <ul className="flex flex-col gap-2">
                {untagged.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-ivory p-3">
                    <div className="flex min-w-0 flex-[1_1_180px] flex-col">
                      <b className="truncate">
                        {titleOf(p)} · {p.label}
                      </b>
                      <span className="text-[13px] text-muted-ink">
                        <span className="num">{formatLKR(p.amountCents)}</span> · {p.status === "paid" ? `paid ${formatDate(p.paidAt!)}` : `due ${formatDate(p.dueDate!)}`}
                      </span>
                    </div>
                    <TagButton weddingId={weddingId} paymentId={p.id} eventId={e.id} label={`Tag to ${e.title}`} name={`${titleOf(p)} · ${p.label}`} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        {editor && (
          <section aria-label="Event details" className={`${card} flex-[1_1_320px]`}>
            <h2 className="font-display text-[22px] font-bold text-ink">Details</h2>
            <EventForm
              key={`${e.id}-${e.date.getTime()}-${e.title}`}
              weddingId={weddingId}
              eventId={e.id}
              defaultDate={toInputDate(e.date)}
              initial={{
                kind: e.kind as EventKind,
                title: e.title,
                date: toInputDate(e.date),
                startTime: e.startTime ?? "",
                venueName: e.venueName ?? "",
                city: e.city ?? "",
                guests: e.guestCount ? String(e.guestCount) : "",
              }}
            />
          </section>
        )}
      </div>
    </>
  );
}
