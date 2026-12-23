/**
 * A small burst of Kandyan-coloured petals for happy moments (saved, paid).
 * Pure CSS, plays once, hidden from screen readers, and off with reduced motion.
 * Put it inside a `relative` box; it centres itself.
 */
const COLOURS = ["bg-antique-gold", "bg-kandyan-red", "bg-betel-green", "bg-gold-deep"];

export function Petals({ count = 10, spread = 64 }: { count?: number; spread?: number }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-0">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.25 : 0);
        const dist = spread * (i % 3 === 0 ? 1 : 0.78);
        return (
          <span
            key={i}
            className={`absolute -top-1 -left-1.5 h-2 w-3 rounded-[999px_0] opacity-0 ${COLOURS[i % COLOURS.length]}`}
            style={
              {
                "--dx": `${Math.round(Math.cos(angle) * dist)}px`,
                "--dy": `${Math.round(Math.sin(angle) * dist)}px`,
                "--rot": `${(i % 2 ? 1 : -1) * (90 + i * 20)}deg`,
                animation: `petal 900ms var(--ease-out-soft) ${120 + (i % 3) * 40}ms both`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}
