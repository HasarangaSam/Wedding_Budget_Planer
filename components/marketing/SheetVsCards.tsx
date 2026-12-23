"use client";

import { useState } from "react";
import { CategoryIcon } from "@/components/app/CategoryIcon";

/**
 * The same wedding shown two ways: the spreadsheet couples keep today, and MangalaMate's cards.
 * A two-tab switch, so the difference is something people do rather than read about.
 */
const SHEET = [
  ["Item", "Budget", "Paid", "Notes"],
  ["Hotel adv", "2000000", "500000", "2nd pymt march??"],
  ["Photo", "500000", "440000", "bal on day - ask Kasun"],
  ["Poruwa + deco", "350000", "250000", "#REF!"],
  ["Drummers", "125000", "50000", "paid? check WhatsApp"],
  ["TOTAL", "=SUM(B2:B5)", "=SUM(C2:C6)", ""],
];

const CARDS = [
  { icon: "plate", name: "Venue & food", paid: 500_000, of: 2_000_000, note: "2nd payment Rs. 750,000 · 15 Mar" },
  { icon: "camera", name: "Photography & video", paid: 440_000, of: 500_000, note: "Balance Rs. 60,000 · on the day" },
  { icon: "flower", name: "Décor & Poruwa", paid: 250_000, of: 350_000, note: "Balance Rs. 100,000 · 10 May" },
  { icon: "drum", name: "Music & drummers", paid: 50_000, of: 125_000, note: "Balance Rs. 75,000 · 14 May" },
];

const rs = (n: number) => `Rs. ${n.toLocaleString("en-LK")}`;

export function SheetVsCards() {
  const [view, setView] = useState<"sheet" | "cards">("sheet");
  const tabs = [
    { id: "sheet", label: "In a spreadsheet" },
    { id: "cards", label: "In MangalaMate" },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Show the budget" className="mx-auto flex w-full max-w-[420px] rounded-full border-2 border-gold-line bg-white p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={view === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setView(t.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                const next = view === "sheet" ? "cards" : "sheet";
                setView(next);
                document.getElementById(`tab-${next}`)?.focus();
              }
            }}
            tabIndex={view === t.id ? 0 : -1}
            className={`min-h-11 flex-1 rounded-full px-4 text-[15px] font-bold transition-colors ${view === t.id ? "bg-kandyan-red text-white" : "text-muted-ink hover:text-kandyan-red"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mx-auto w-full max-w-[760px]">
        {view === "sheet" ? (
          <div id="panel-sheet" role="tabpanel" aria-labelledby="tab-sheet" className="overflow-hidden rounded-[18px] border border-[#c8c8c8] bg-white [animation:fade-in_240ms_ease_both]">
            <div className="flex items-center gap-2 border-b border-[#c8c8c8] bg-[#f3f3f3] px-3 py-2 text-[13px] text-[#555]">
              <span aria-hidden="true" className="flex gap-1">
                <span className="size-2.5 rounded-full bg-[#d9d9d9]" />
                <span className="size-2.5 rounded-full bg-[#d9d9d9]" />
                <span className="size-2.5 rounded-full bg-[#d9d9d9]" />
              </span>
              Budget_FINAL_v7 (Kasun edits).xlsx
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse font-mono text-[13px] text-[#333]">
                <tbody>
                  {SHEET.map((row, r) => (
                    <tr key={r} className={r === 0 ? "bg-[#f3f3f3] font-bold" : ""}>
                      {row.map((c, i) => (
                        <td key={i} className={`border border-[#dcdcdc] px-2 py-1.5 ${c.startsWith("#") ? "text-[#b00020]" : ""} ${i > 0 && i < 3 ? "text-right" : ""}`}>
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-[#dcdcdc] bg-[#fafafa] px-3 py-2 text-[14px] text-[#555]">
              Who paid what? When is the next balance due? Scroll, squint, ask the family group chat.
            </p>
          </div>
        ) : (
          <div id="panel-cards" role="tabpanel" aria-labelledby="tab-cards" className="grid gap-3 sm:grid-cols-2">
            {CARDS.map((c, i) => {
              const pct = Math.round((c.paid / c.of) * 100);
              return (
                <div
                  key={c.name}
                  className="flex flex-col gap-2 rounded-card border border-gold-line bg-white p-4 shadow-gold"
                  style={{ animation: `pop-in 380ms var(--ease-spring) ${i * 60}ms both` }}
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon icon={c.icon} index={i} size={40} />
                    <b className="text-[16px]">{c.name}</b>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-[26px] font-bold">{rs(c.paid)}</span>
                    <span className="text-[13px] text-muted-ink">paid of {rs(c.of)}</span>
                  </div>
                  <span className="h-2 overflow-hidden rounded-full bg-sandal">
                    <span className="block h-full rounded-full bg-betel-green" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="text-[13px] font-bold text-gold-ink">Next: {c.note}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
