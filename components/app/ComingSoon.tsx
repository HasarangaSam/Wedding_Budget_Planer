import Image from "next/image";

/** Friendly placeholder for pages that later build phases fill in. */
export function ComingSoon({
  title,
  phase,
  children,
  image = "/images/mate-start.webp",
}: {
  title: string;
  phase: string;
  children: React.ReactNode;
  image?: string;
}) {
  return (
    <section className="flex flex-wrap items-center gap-6 rounded-card border border-gold-line bg-white p-6 shadow-gold">
      <Image src={image} alt="" width={160} height={160} className="mate flex-none" />
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2">
        <h1 className="text-[34px] leading-tight">{title}</h1>
        <p className="leading-relaxed text-muted-ink">{children}</p>
        <span className="self-start rounded-full bg-gold-soft px-3 py-1 text-sm font-bold text-gold-ink">Coming in {phase}</span>
      </div>
    </section>
  );
}
