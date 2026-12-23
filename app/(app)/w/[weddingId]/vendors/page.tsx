import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VendorStatusChip } from "@/components/app/VendorStatusChip";
import { getVendors } from "@/lib/data/vendors";
import { daysUntil, relativeDue } from "@/lib/dates";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";

export const metadata: Metadata = { title: "Vendors" };

const ORDER = { booked: 0, considering: 1, done: 2 } as const;

export default async function VendorsPage(props: PageProps<"/w/[weddingId]/vendors">) {
  const { weddingId } = await props.params;
  const { member } = await requireMember(weddingId);
  const all = await getVendors(weddingId);
  if (!all) notFound();
  const vendors = [...all.vendors].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const editor = canEdit(member.role);
  const booked = vendors.filter((v) => v.status !== "considering");
  const contractTotal = booked.reduce((s, v) => s + (v.contractCents || v.bookedCents), 0);
  const base = `/w/${weddingId}/vendors`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[34px] leading-tight sm:text-[40px]">Vendors</h1>
          <span className="text-[15px] text-muted-ink">
            {vendors.length === 0
              ? "Hotels, photographers, drummers… all in one place."
              : `${booked.length} booked · ${formatLKR(contractTotal)} in contracts`}
          </span>
        </div>
        {editor && (
          <Link href={`${base}/new`} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-kandyan-red px-5 font-bold text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add vendor
          </Link>
        )}
      </div>

      {vendors.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-card border border-gold-line bg-white px-5 py-10 text-center shadow-gold">
          <Image src="/images/mate-start.webp" alt="" width={160} height={160} className="mate" />
          <h2 className="font-display text-2xl font-bold">No vendors yet</h2>
          <p className="max-w-[420px] text-muted-ink">
            Add your hotel, photographer or drummers with their advance and balance. We&apos;ll remind you before each payment.
          </p>
        </section>
      ) : (
        <div className="stagger grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
          {vendors.map((v) => {
            const late = v.next && daysUntil(v.next.dueDate) < 0;
            return (
              <Link
                key={v.id}
                href={`${base}/${v.id}`}
                className="flex flex-col gap-3 rounded-[26px] border border-gold-line bg-white p-[18px] text-ink shadow-gold lift hover:border-antique-gold"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col">
                    <b className="text-[17px] leading-tight">{v.name}</b>
                    <span className="text-[13px] text-muted-ink">{[v.categoryName, v.packageName].filter(Boolean).join(" · ")}</span>
                  </div>
                  <VendorStatusChip status={v.status} />
                </div>
                {v.contractCents > 0 || v.bookedCents > 0 ? (
                  <>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-2xl font-bold num">{formatLKR(v.paidCents)}</span>
                      <span className="text-[13px] text-muted-ink num">paid of {formatLKR(v.contractCents || v.bookedCents)}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-sandal" aria-hidden="true">
                      <div className={`fill-in h-full rounded-full ${v.pctPaid >= 100 ? "bg-betel-green" : "bg-kandyan-red"}`} style={{ width: `${Math.min(100, v.pctPaid)}%` }} />
                    </div>
                  </>
                ) : (
                  <span className="text-[13px] text-muted-ink">No contract amount yet</span>
                )}
                {v.next ? (
                  <span className={`rounded-2xl px-3 py-2 text-[13px] font-bold ${late ? "bg-amber-soft text-amber-ink" : "bg-ivory text-muted-ink"}`}>
                    Next: {v.next.label} · <span className="num">{formatLKR(v.next.amountCents)}</span> · {relativeDue(v.next.dueDate)}
                  </span>
                ) : v.status === "booked" && v.pctPaid >= 100 ? (
                  <span className="rounded-2xl bg-green-soft px-3 py-2 text-[13px] font-bold text-green-ink">Fully paid</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
