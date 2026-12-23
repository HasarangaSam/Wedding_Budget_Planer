import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkPaidButton } from "@/components/app/MarkPaidButton";
import { VendorStatusChip } from "@/components/app/VendorStatusChip";
import { getVendor } from "@/lib/data/vendors";
import { daysUntil, formatDate, relativeDue } from "@/lib/dates";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { telLink, whatsappLink } from "@/lib/phone";
import { canEdit } from "@/lib/roles";

export const metadata: Metadata = { title: "Vendor" };

const KIND_LABEL: Record<string, string> = {
  "bank-transfer": "Bank transfer screenshot",
  receipt: "Receipt photo",
  contract: "Contract",
  other: "File",
};

export default async function VendorPage(props: PageProps<"/w/[weddingId]/vendors/[vendorId]">) {
  const { weddingId, vendorId } = await props.params;
  const { member } = await requireMember(weddingId);
  const found = await getVendor(weddingId, vendorId);
  if (!found) notFound();
  const { vendor: v, vendors, files, data } = found;
  const editor = canEdit(member.role);
  const base = `/w/${weddingId}`;
  const payerLabel = new Map(data.wedding.payers.map((p) => [p.key, p.label]));
  payerLabel.set("shared", "Shared");

  const steps = [...v.payments].sort((a, b) => (a.paidAt ?? a.dueDate)!.getTime() - (b.paidAt ?? b.dueDate)!.getTime());
  const total = v.contractCents || v.bookedCents;
  const payers = [...new Set(v.payments.map((p) => payerLabel.get(p.payerKey) ?? p.payerKey))];
  const contracts = files.filter((f) => f.kind === "contract");
  const wa = whatsappLink(v.phone);
  const tel = telLink(v.phone);
  const others = vendors.filter((o) => o.id !== v.id).slice(0, 6);
  const left = total - v.paidCents;

  const card = "flex min-w-0 flex-col gap-4 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold sm:p-6";
  const contactBtn = "inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-gold-line-strong bg-white px-4 text-sm font-bold text-ink";

  return (
    <>
      <Link href={`${base}/vendors`} className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-kandyan-red">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All vendors
      </Link>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_420px] flex-col gap-5">
          <section className={card} aria-label="Vendor">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <h1 className="text-[30px] leading-tight sm:text-[36px]">{v.name}</h1>
                <span className="text-[15px] text-muted-ink">{[v.categoryName, v.packageName].filter(Boolean).join(" · ")}</span>
              </div>
              <VendorStatusChip status={v.status} />
            </div>
            {(wa || v.email) && (
              <div className="flex flex-wrap gap-2">
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={contactBtn}>
                    WhatsApp
                  </a>
                )}
                {tel && (
                  <a href={tel} className={contactBtn}>
                    Call
                  </a>
                )}
                {v.email && (
                  <a href={`mailto:${v.email}`} className={contactBtn}>
                    Email
                  </a>
                )}
              </div>
            )}
            {total > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-[26px] font-bold num">
                    {formatLKR(v.paidCents)} <span className="font-sans text-sm font-semibold text-muted-ink">paid of {formatLKR(total)}</span>
                  </span>
                  <b className="text-betel-green">{v.pctPaid}%</b>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-sandal" aria-hidden="true">
                  <div className="fill-in h-full rounded-full bg-betel-green" style={{ width: `${Math.min(100, v.pctPaid)}%` }} />
                </div>
              </div>
            )}
          </section>

          <section className={card} aria-label="Payment schedule">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-[22px] font-bold text-ink">Payment schedule</h2>
              {steps.some((s) => s.status === "planned") && <span className="text-[13px] font-bold text-gold-ink">Email reminders on · 7 days &amp; 1 day before</span>}
            </div>
            {steps.length === 0 ? (
              <p className="rounded-[20px] bg-ivory p-4 text-[15px] text-muted-ink">No payments yet.</p>
            ) : (
              <ol className="flex flex-col">
                {steps.map((p, i) => {
                  const paid = p.status === "paid";
                  const late = !paid && p.dueDate && daysUntil(p.dueDate) < 0;
                  const proof = files.filter((f) => f.paymentId === p.id);
                  const last = i === steps.length - 1;
                  return (
                    <li key={p.id} className="flex gap-3.5">
                      <div className="flex flex-none flex-col items-center">
                        <span
                          className={`flex size-9 items-center justify-center rounded-full border-[3px] text-sm font-extrabold ${
                            paid ? "border-betel-green bg-betel-green text-white" : late ? "border-amber-line bg-white text-amber-ink" : "border-gold-line-strong bg-white text-muted-ink"
                          }`}
                        >
                          {paid ? "✓" : i + 1}
                        </span>
                        {!last && <span className={`w-[3px] flex-1 ${paid ? "bg-betel-green" : "bg-gold-line"}`} />}
                      </div>
                      <div className={`flex min-w-0 flex-1 flex-wrap items-start justify-between gap-2 ${last ? "" : "pb-5"}`}>
                        <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1">
                          <b>
                            {p.label} · <span className="num">{formatLKR(p.amountCents)}</span>
                          </b>
                          <span className={`text-[13px] font-semibold ${paid ? "text-betel-green" : late ? "text-amber-ink" : "text-muted-ink"}`}>
                            {paid
                              ? `Paid ${formatDate(p.paidAt!)} by ${payerLabel.get(p.payerKey) ?? p.payerKey}`
                              : `Due ${formatDate(p.dueDate!)} · ${relativeDue(p.dueDate!)}`}
                          </span>
                          {proof.length > 0 ? (
                            <Link href={`${base}/receipts?payment=${p.id}`} className="inline-flex min-h-9 items-center gap-1 self-start text-[13px] font-bold text-kandyan-red underline">
                              {proof.length === 1 ? KIND_LABEL[proof[0].kind] : `${proof.length} files`}
                            </Link>
                          ) : (
                            paid &&
                            editor && (
                              <Link
                                href={`${base}/receipts?add=${p.id}`}
                                className="inline-flex min-h-11 items-center self-start rounded-full border-2 border-dashed border-gold-deep px-3 text-[13px] font-bold text-gold-ink"
                              >
                                Add proof<span className="hidden sm:inline">: receipt or bank screenshot</span>
                              </Link>
                            )
                          )}
                        </div>
                        {!paid && editor && <MarkPaidButton weddingId={weddingId} paymentId={p.id} />}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {left > 0 && v.paidCents > 0 && (
              <p className="rounded-2xl bg-green-soft px-4 py-3 text-sm font-bold text-green-ink">
                Only {formatLKR(left)} left for {v.name}.
              </p>
            )}
            {editor && (
              <Link
                href={`${base}/add?vendor=${v.id}`}
                className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-dashed border-gold-deep font-bold text-kandyan-red"
              >
                + Add a payment
              </Link>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_260px] flex-col gap-5">
          <section className={card} aria-label="Details">
            <h2 className="font-display text-[22px] font-bold text-ink">Details</h2>
            <dl className="flex flex-col gap-2.5 text-sm">
              {payers.length > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-ink">Who&apos;s paying</dt>
                  <dd className="text-right font-bold">{payers.join(", ")}</dd>
                </div>
              )}
              {v.contractCents > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-ink">Contract</dt>
                  <dd className="font-bold num">{formatLKR(v.contractCents)}</dd>
                </div>
              )}
              {contracts.length > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-ink">Contract file</dt>
                  <dd>
                    <Link href={`${base}/receipts?kind=contract`} className="font-bold text-kandyan-red underline">
                      {contracts[0].name}
                    </Link>
                  </dd>
                </div>
              )}
              {v.phone && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-ink">Phone</dt>
                  <dd className="font-bold">{v.phone}</dd>
                </div>
              )}
            </dl>
            {v.notes && <p className="rounded-2xl bg-ivory p-3.5 text-sm leading-relaxed whitespace-pre-line">{v.notes}</p>}
          </section>

          {others.length > 0 && (
            <section className={card} aria-label="Other vendors">
              <h2 className="font-display text-[22px] font-bold text-ink">Other vendors</h2>
              <ul className="flex flex-col gap-1">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link href={`${base}/vendors/${o.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 hover:bg-ivory">
                      <b className="min-w-0 truncate text-sm">{o.name}</b>
                      <span className="flex-none text-xs font-bold text-muted-ink">
                        {o.status === "considering" ? "Considering" : `${o.pctPaid}% paid`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
