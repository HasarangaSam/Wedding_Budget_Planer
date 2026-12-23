/** The dashboard ring: share of the budget paid. The number is real text for screen readers. */
export function BudgetRing({ pct, size = 150 }: { pct: number; size?: number }) {
  const r = 70;
  const circumference = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 180 180" aria-hidden="true">
        <circle cx="90" cy="90" r={r} fill="none" className="stroke-sandal" strokeWidth="22" />
        {shown > 0 && (
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            strokeWidth="22"
            strokeLinecap="round"
            strokeDasharray={`${(shown / 100) * circumference} ${circumference}`}
            transform="rotate(-90 90 90)"
            className={`${pct > 100 ? "stroke-amber-line" : "stroke-betel-green"} [animation:ring-draw_1.1s_var(--ease-out-soft)_0.2s_both]`}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[38px] leading-none font-semibold num">{pct}%</span>
        <span className="text-sm font-semibold text-muted-ink">paid</span>
      </div>
    </div>
  );
}
