import type { ReactNode } from "react";

/** Magul Maduwa arch: rounded top, gold outline. Wraps hero art and mascot pictures. */
export function ArchFrame({
  children,
  tone = "sandal",
  className = "",
}: {
  children: ReactNode;
  tone?: "sandal" | "ivory";
  className?: string;
}) {
  const bg = tone === "sandal" ? "bg-sandal" : "bg-ivory";
  return (
    <div
      className={`rounded-arch relative aspect-[4/5] w-full overflow-hidden outline-2 outline-offset-8 outline-antique-gold ${bg} ${className}`}
    >
      {children}
    </div>
  );
}
