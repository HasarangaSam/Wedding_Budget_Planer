"use client";

/** Pill button that toggles (aria-pressed). Used for categories, payers, filters and shortcuts. */
export function Chip({
  pressed,
  onClick,
  children,
  size = "md",
  tone = "red",
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
  size?: "sm" | "md";
  tone?: "red" | "green";
}) {
  const on = tone === "green" ? "border-betel-green bg-betel-green text-white" : "border-kandyan-red bg-kandyan-red text-white";
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex-none rounded-full border-2 font-bold transition-colors ${size === "sm" ? "min-h-11 px-3.5 text-sm" : "min-h-11 px-4 text-[15px]"} ${
        pressed ? on : "border-gold-line-strong bg-white text-ink hover:border-antique-gold"
      }`}
    >
      {children}
    </button>
  );
}

/** A wrapping or sideways-scrolling row of chips with an accessible group label. */
export function ChipRow({ label, children, scroll = false }: { label: string; children: React.ReactNode; scroll?: boolean }) {
  return (
    <div role="group" aria-label={label} className={`flex gap-2 ${scroll ? "no-scrollbar -mx-5 overflow-x-auto px-5 pb-0.5" : "flex-wrap"}`}>
      {children}
    </div>
  );
}
