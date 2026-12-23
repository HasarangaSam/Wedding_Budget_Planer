import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { MarkPaidButton } from "@/components/app/MarkPaidButton";
import { categorySummaries } from "@/lib/budget";
import { getBudgetData } from "@/lib/data/budget";
import { dueState, formatDate, relativeDue } from "@/lib/dates";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";
import { PlanForm } from "./PlanForm";

export const metadata: Metadata = { title: "Category" };

export default async function CategoryPage(props: PageProps<"/w/[weddingId]/budget/[categoryId]">) {
  const { weddingId, categoryId } = await props.params;
  const { fix } = await props.searchParams;
  const { member } = await requireMember(weddingId);
  const data = await getBudgetData(weddingId);
  if (!data) notFound();
  const index = data.categories.findIndex((c) => c.id === categoryId);
  if (index < 0) notFound();
  const c = categorySummaries(data.categories, data.payments)[index];
  const cushion = data.categories.find((x) => x.key === "buffer");
  const editor = canEdit(member.role);
  const payerLabel = new Map(data.wedding.payers.map((p) => [p.key, p.label]));
  payerLabel.set("shared", "Shared");

  const mine = data.payments.filter((p) => p.categoryId === categoryId);
  const planned = mine.filter((p) => p.status === "planned").sort((a, b) => (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0));
  const paid = mine.filter((p) => p.status === "paid").sort((a, b) => (b.paidAt?.getTime() ?? 0) - (a.paidAt?.getTime() ?? 0));
  const stillCents = planned.reduce((s, p) => s + p.amountCents, 0);
  const base = `/w/${weddingId}`;

  return (
    <>
      <Link href={`${base}/budget`} className="inline-flex min-h-11 items-center gap-1.5 self-start font-bold text-kandyan-red">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        Budget
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <CategoryIcon icon={c.icon} index={index} size={56} />
          <h1 className="min-w-0 text-[32px] leading-tight sm:text-[38px]">{c.name}</h1>
        </div>
        {editor && (
          <Link
            href={`${base}/add?category=${c.id}`}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-kandyan-red px-5 font-bold text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add expense here
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="flex flex-col rounded-[18px] border border-gold-line bg-white px-4 py-2.5 shadow-gold">
          <span className="text-xs font-bold text-muted-ink">Planned</span>
          <b className="font-display text-xl font-bold num">{formatLKR(c.plannedCents)}</b>
        </div>
        <div className="flex flex-col rounded-[18px] bg-green-soft px-4 py-2.5">
          <span className="text-xs font-bold text-green-ink">Paid</span>
          <b className="font-display text-xl font-bold num">{formatLKR(c.paidCents)}</b>
        </div>
        <div className="flex flex-col rounded-[18px] bg-gold-soft px-4 py-2.5">
          <span className="text-xs font-bold text-gold-ink">Still to pay</span>
          <b className="font-display text-xl font-bold num">{formatLKR(stillCents)}</b>
        </div>
        {c.state === "over" && (
          <div className="flex flex-col rounded-[18px] bg-amber-soft px-4 py-2.5">
            <span className="text-xs font-bold text-amber-ink">Over plan</span>
            <b className="font-display text-xl font-bold num">{formatLKR(c.overCents)}</b>
          </div>
        )}
      </div>

      {editor && (
        <PlanForm
          weddingId={weddingId}
          categoryId={c.id}
          isCushion={c.key === "buffer"}
          plannedCents={c.plannedCents}
          suggestedCents={fix === "1" && c.overCents > 0 ? c.bookedCents : null}
          cushionCents={cushion && cushion.id !== c.id ? cushion.plannedCents : null}
        />
      )}

      <section aria-label="Expenses" className="flex flex-col gap-3 rounded-[28px] border border-gold-line bg-white p-5 shadow-gold sm:p-6">
        <h2 className="font-display text-[22px] font-bold text-ink">Expenses</h2>
        {mine.length === 0 ? (
          <p className="rounded-[20px] bg-ivory p-4 text-[15px] text-muted-ink">
            Nothing here yet.
            {editor && (
              <>
                {" "}
                <Link href={`${base}/add?category=${c.id}`} className="font-bold text-kandyan-red underline">
                  Add the first expense
                </Link>
              </>
            )}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {[...planned, ...paid].map((p) => {
              const state = dueState(p);
              return (
                <li
                  key={p.id}
                  className={`flex flex-wrap items-center gap-3 rounded-[20px] p-3.5 ${state === "late" ? "bg-amber-soft" : "bg-ivory"}`}
                >
                  <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-0.5">
                    <span className="font-bold">{p.vendorName ? `${p.vendorName} · ${p.label}` : p.label}</span>
                    <span className="text-[13px] text-muted-ink">
                      {payerLabel.get(p.payerKey) ?? p.payerKey} ·{" "}
                      {p.status === "paid" ? (
                        <span className="font-bold text-betel-green">Paid {p.paidAt ? formatDate(p.paidAt) : ""}</span>
                      ) : (
                        <span className={`font-bold ${state === "late" ? "text-amber-ink" : ""}`}>
                          Due {p.dueDate ? `${relativeDue(p.dueDate)} (${formatDate(p.dueDate)})` : "later"}
                        </span>
                      )}
                    </span>
                  </div>
                  <b className="font-display text-xl font-bold num">{formatLKR(p.amountCents)}</b>
                  {editor && p.status === "planned" && <MarkPaidButton weddingId={weddingId} paymentId={p.id} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
