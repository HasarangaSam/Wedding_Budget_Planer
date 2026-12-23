import Image from "next/image";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { LotusDivider } from "@/components/kandyan/LotusDivider";
import { Logo } from "@/components/kandyan/Logo";

/** Shared layout for register / sign in / password pages: Mate in an arch beside the form. */
export function AuthShell({
  image,
  imageAlt,
  title,
  intro,
  children,
}: {
  image: string;
  imageAlt: string;
  title: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <header className="mx-auto w-full max-w-[1200px] px-5 py-5">
        <Logo size="lg" />
      </header>
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-wrap items-center justify-center gap-8 px-5 pb-16 sm:gap-10">
        <div className="hidden w-full max-w-[300px] flex-[0_1_300px] sm:block">
          <div className="rounded-arch relative aspect-[4/5] w-full overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold">
            <Image src={image} alt={imageAlt} fill loading="eager" sizes="300px" className="mate object-contain object-bottom p-3" />
          </div>
        </div>
        <section className="flex w-full max-w-[440px] flex-[1_1_360px] flex-col gap-5">
          <div className="flex items-end gap-4">
            {/* On phones Mate sits small beside the title so the form stays on the first screen. */}
            <div className="relative size-20 flex-none overflow-hidden rounded-t-full border-2 border-antique-gold bg-sandal sm:hidden">
              <Image src={image} alt="" fill sizes="80px" className="mate object-contain object-bottom p-1" />
            </div>
            <h1 className="text-[32px] leading-tight sm:text-[40px]">{title}</h1>
          </div>
          <LotusDivider />
          <p className="-mt-1 text-[17px] leading-relaxed text-muted-ink">{intro}</p>
          {children}
        </section>
      </main>
    </div>
  );
}
