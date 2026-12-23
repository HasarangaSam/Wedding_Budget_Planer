import Link from "next/link";
import { MarkPaidButton } from "@/components/app/MarkPaidButton";
import { SnoozeButton } from "@/components/app/SnoozeButton";
import type { PlainPayment } from "@/lib/budget";
import { daysUntil, formatDate, monthShort, relativeDue } from "@/lib/dates";
import { formatLKR } from "@/lib/money";

/** One payment in the Payments timeline and calendar list. Cards, not table rows. */
export function PaymentRow({
  p,
  title,
  payer,
  weddingId,
  canEdit,
  extra,
}: {
  /** An extra action at the end of the row (e.g. "Untag" on an event page). */
  extra?: React.ReactNode;
  p: PlainPayment;
  title: string;
  payer: string;
  weddingId: string;
  canEdit: boolean;
}) {
  const paid = p.status === "paid";
  const date = (paid ? p.paidAt : p.dueDate)!;
  const days = paid ? 0 : daysUntil(date);
  const late = !paid && days < 0;
  const snoozed = !paid && p.snoozedUntil && daysUntil(p.snoozedUntil) > 0;
  const note = paid
    ? `paid ${formatDate(date)} · ${payer}`
    : late
      ? `${relativeDue(date)}, did you pay?`
      : `${relativeDue(date)} · ${payer}`;
  const base = `/w/${weddingId}`;

  return (
    <li className={`flex flex-wrap items-center gap-3 rounded-[20px] border p-3 ${late ? "border-amber-line/60 bg-amber-soft" : "border-gold-line bg-white"}`}>
      <div className={`flex w-[52px] flex-none flex-col rounded-[14px] py-1.5 text-center ${late ? "bg-white text-amber-ink" : paid ? "bg-green-soft text-green-ink" : "bg-sandal text-kandyan-red"}`}>
        <span className="text-[11px] font-extrabold uppercase">{monthShort(date)}</span>
        <span className="font-display text-[22px] leading-tight font-bold text-ink num">{String(date.getUTCDate()).padStart(2, "0")}</span>
      </div>
      <div className="flex min-w-0 flex-[1_1_170px] flex-col gap-0.5">
        {p.vendorId ? (
          <Link href={`${base}/vendors/${p.vendorId}`} className="font-bold hover:underline">
            {title}
          </Link>
        ) : (
          <b>{title}</b>
        )}
        <span className={`text-[13px] ${late ? "font-bold text-amber-ink" : "text-muted-ink"}`}>
          {p.label} · {note}
        </span>
        {paid && !p.attachmentCount && canEdit && (
          <Link href={`${base}/receipts?add=${p.id}`} className="self-start text-xs font-bold text-gold-ink underline">
            No proof yet · add it
          </Link>
        )}
      </div>
      <b className="font-display text-xl font-bold num">{formatLKR(p.amountCents)}</b>
      {paid ? (
        <span className="inline-flex min-h-10 flex-none items-center gap-1 rounded-full bg-green-soft px-3 text-[13px] font-extrabold text-betel-green">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          Paid
        </span>
      ) : (
        canEdit && (
          <div className="flex flex-wrap items-center justify-end gap-1">
            {snoozed ? (
              <span role="status" className="px-2 text-xs font-bold text-green-ink">
                Snoozed until {formatDate(p.snoozedUntil!)}
              </span>
            ) : (
              days <= 7 && <SnoozeButton weddingId={weddingId} paymentId={p.id} />
            )}
            <MarkPaidButton weddingId={weddingId} paymentId={p.id} />
          </div>
        )
      )}
      {extra}
    </li>
  );
}
