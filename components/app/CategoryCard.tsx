import Link from "next/link";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import type { CategorySummary } from "@/lib/budget";
import { formatLKR } from "@/lib/money";

const CHIP: Record<CategorySummary["state"], string> = {
  over: "bg-amber-soft text-amber-ink",
  full: "bg-green-soft text-green-ink",
  none: "bg-ivory text-muted-ink",
  cushion: "bg-ivory text-muted-ink",
  partial: "bg-ivory text-muted-ink",
};
const BAR: Record<CategorySummary["state"], string> = {
  over: "bg-amber-line",
  full: "bg-betel-green",
  none: "bg-kandyan-red",
  cushion: "bg-kandyan-red",
  partial: "bg-kandyan-red",
};

/** Budget card: icon, paid of planned, a chunky bar and a status chip. */
export function CategoryCard({ c, index, href, filtered }: { c: CategorySummary; index: number; href: string; filtered?: boolean }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-3 rounded-[26px] border border-gold-line bg-white p-[18px] text-ink shadow-gold transition-colors hover:border-antique-gold"
    >
      <div className="flex items-center gap-3">
        <CategoryIcon icon={c.icon} index={index} />
        <span className="min-w-0 flex-1 text-base leading-tight font-extrabold">{c.name}</span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="font-display text-2xl font-bold num">{formatLKR(c.paidCents)}</span>
        <span className="text-[13px] text-muted-ink num">
          {filtered ? `paid · ${formatLKR(c.bookedCents)} booked` : `paid of ${formatLKR(c.plannedCents)}`}
        </span>
      </div>
      {!filtered && (
        <div className="h-2.5 overflow-hidden rounded-full bg-sandal" aria-hidden="true">
          <div className={`h-full rounded-full ${BAR[c.state]}`} style={{ width: `${c.state === "over" ? 100 : c.pctPaid}%` }} />
        </div>
      )}
      {!filtered && <span className={`self-start rounded-full px-2.5 py-1 text-xs font-extrabold ${CHIP[c.state]}`}>{c.chip}</span>}
    </Link>
  );
}
