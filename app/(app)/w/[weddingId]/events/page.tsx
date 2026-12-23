import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBudgetData } from "@/lib/data/budget";
import { daysUntil, formatDate } from "@/lib/dates";
import { eventTotals, to12h } from "@/lib/events";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage(props: PageProps<"/w/[weddingId]/events">) {
  const { weddingId } = await props.params;
  const { member } = await requireMember(weddingId);
  const data = await getBudgetData(weddingId);
  if (!data) notFound();
  const editor = canEdit(member.role);
  const base = `/w/${weddingId}`;
  const totals = eventTotals(data.payments);
  const untagged = data.payments.filter((p) => !p.eventId).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[34px] leading-tight sm:text-[40px]">Your events</h1>
          <span className="text-[15px] text-muted-ink">Engagement, Poruwa day, homecoming and more, each with its own spend.</span>
        </div>
        {editor && (
          <Link href={`${base}/events/new`} className="inline-flex min-h-12 items-center rounded-full bg-kandyan-red px-5 font-extrabold text-white no-underline">
            + Add an event
          </Link>
        )}
      </div>

      {data.events.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-card border border-gold-line bg-white p-8 text-center shadow-gold">
          <Image src="/images/mate-celebrate.webp" alt="" width={140} height={140} className="mate" />
          <p className="text-[15px] text-muted-ink">No events yet. Add your engagement, homecoming or anything else you&apos;re planning.</p>
        </div>
      ) : (
        <ul className="stagger grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]">
          {data.events.map((e) => {
            const d = daysUntil(e.date);
            const main = e.kind === "wedding";
            const t = totals.get(e.id);
            const when = [formatDate(e.date), to12h(e.startTime) && (main ? `Poruwa ${to12h(e.startTime)}` : to12h(e.startTime))].filter(Boolean).join(" · ");
            const where = [e.venueName, e.city].filter(Boolean).join(", ");
            return (
              <li key={e.id}>
                <Link
                  href={`${base}/events/${e.id}`}
                  className={`lift flex h-full flex-col gap-2 rounded-tile px-5 py-[18px] no-underline ${main ? "bg-kandyan-red text-white" : "border border-gold-line bg-white text-ink shadow-gold"}`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <b className="text-[17px]">{e.title}</b>
                    <span
                      className={`flex-none rounded-full px-2.5 py-1 text-xs font-extrabold ${
                        d < 0 ? "bg-green-soft text-betel-green" : main ? "bg-antique-gold text-ink" : "bg-gold-soft text-gold-ink"
                      }`}
                    >
                      {d < 0 ? "Done" : d === 0 ? "Today" : d === 1 ? "Tomorrow" : `${d} days`}
                    </span>
                  </span>
                  <span className={`text-[13px] ${main ? "text-white/85" : "text-muted-ink"}`}>
                    {when}
                    {where && (
                      <>
                        <br />
                        {where}
                      </>
                    )}
                    {e.guestCount ? ` · ${e.guestCount} guests` : ""}
                  </span>
                  <span className="mt-auto flex items-baseline gap-2 pt-1">
                    {t ? (
                      <>
                        <span className="font-display text-2xl font-bold num">{formatLKR(t.paidCents + t.plannedCents)}</span>
                        <span className={`text-[13px] ${main ? "text-white/85" : "text-muted-ink"}`}>
                          {t.plannedCents > 0 ? `${formatLKR(t.plannedCents)} still to pay` : "all paid"}
                        </span>
                      </>
                    ) : (
                      <span className={`text-[13px] font-bold ${main ? "text-white/85" : "text-gold-ink"}`}>No payments tagged yet</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {untagged > 0 && data.events.length > 0 && (
        <p className="text-sm text-muted-ink">
          {untagged === 1 ? "1 payment isn't" : `${untagged} payments aren't`} tagged to an event. Open an event to tag them, or pick the event when you add an expense.
        </p>
      )}
    </>
  );
}
