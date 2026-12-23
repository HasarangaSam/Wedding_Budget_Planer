import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryCard } from "@/components/app/CategoryCard";
import { budgetTotals, categorySummaries } from "@/lib/budget";
import { getBudgetData } from "@/lib/data/budget";
import { formatLKR } from "@/lib/money";
import { requireMember } from "@/lib/permissions";
import { canEdit } from "@/lib/roles";
import { TotalBudgetForm } from "./TotalBudgetForm";

export const metadata: Metadata = { title: "Budget" };

export default async function BudgetPage(props: PageProps<"/w/[weddingId]/budget">) {
  const { weddingId } = await props.params;
  const { payer } = await props.searchParams;
  const { member } = await requireMember(weddingId);
  const data = await getBudgetData(weddingId);
  if (!data) notFound();
  const { wedding, categories, payments } = data;
  const editor = canEdit(member.role);

  const activePayer = wedding.payers.find((p) => p.key === payer);
  const summaries = categorySummaries(
    categories,
    payments,
    activePayer ? { payerKey: activePayer.key, payers: wedding.payers } : undefined,
  );
  const totals = budgetTotals(wedding.totalBudgetCents, payments);
  const cushion = categories.find((c) => c.key === "buffer");
  const familyPaid = activePayer ? summaries.reduce((s, c) => s + c.paidCents, 0) : null;
  const base = `/w/${weddingId}/budget`;

  const filters = [{ key: "", label: "Everyone" }, ...wedding.payers.map((p) => ({ key: p.key, label: p.label }))];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[34px] leading-tight sm:text-[40px]">Your budget</h1>
          <span className="text-[15px] text-muted-ink">{categories.length} categories · tap a card to see its expenses</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <div className="flex flex-col rounded-[18px] border border-gold-line bg-white px-4 py-2.5 shadow-gold">
            <span className="text-xs font-bold text-muted-ink">Planned</span>
            <b className="font-display text-xl font-bold num">{formatLKR(wedding.totalBudgetCents)}</b>
          </div>
          <div className="flex flex-col rounded-[18px] bg-green-soft px-4 py-2.5">
            <span className="text-xs font-bold text-green-ink">{activePayer ? `Paid by ${activePayer.label}` : "Paid"}</span>
            <b className="font-display text-xl font-bold num">{formatLKR(familyPaid ?? totals.paidCents)}</b>
          </div>
          {cushion && (
            <div className="flex flex-col rounded-[18px] bg-gold-soft px-4 py-2.5">
              <span className="text-xs font-bold text-gold-ink">Safety cushion</span>
              <b className="font-display text-xl font-bold num">{formatLKR(cushion.plannedCents)}</b>
            </div>
          )}
        </div>
      </div>

      {editor && <TotalBudgetForm weddingId={weddingId} totalText={formatLKR(wedding.totalBudgetCents).replace("Rs. ", "")} />}

      {wedding.payers.length > 1 && (
        <nav aria-label="Show budget for" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5">
          {filters.map((f) => {
            const on = (activePayer?.key ?? "") === f.key;
            return (
              <Link
                key={f.key || "all"}
                href={f.key ? `${base}?payer=${f.key}` : base}
                aria-current={on ? "true" : undefined}
                scroll={false}
                className={`inline-flex min-h-11 flex-none items-center rounded-full border-2 px-[18px] text-sm font-bold ${
                  on ? "border-kandyan-red bg-kandyan-red text-white" : "border-gold-line-strong bg-white text-ink"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
      )}
      {activePayer && (
        <p className="-mt-2 text-sm text-muted-ink">
          Showing what {activePayer.label.toLowerCase()} has paid and booked. Shared costs are split equally.
        </p>
      )}

      <div className="stagger grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
        {summaries.map((c, i) => (
          <CategoryCard key={c.id} c={c} index={i} href={`${base}/${c.id}`} filtered={Boolean(activePayer)} />
        ))}
        {editor && !activePayer && (
          <Link
            href={`${base}/new`}
            className="lift flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-dashed border-gold-deep p-[18px] font-extrabold text-kandyan-red"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add a category
          </Link>
        )}
      </div>
    </>
  );
}
