import Image from "next/image";
import Link from "next/link";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { LotusDivider } from "@/components/kandyan/LotusDivider";
import { Logo } from "@/components/kandyan/Logo";

/** Phase 0 landing. The full landing page from the design arrives in Phase 5. */
export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <header className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-5">
        <Logo size="lg" />
        <Link href="/sign-in" className="inline-flex min-h-11 items-center font-semibold text-kandyan-red">
          Sign in
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-wrap items-center gap-12 px-6 pt-4 pb-16">
        <section className="page-in flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <h1 className="text-[44px] leading-[1.02] sm:text-[64px]">
            Your wedding budget&apos;s <i className="text-gold-italic">best mate.</i>
          </h1>
          <LotusDivider />
          <p className="max-w-[520px] text-[19px] leading-relaxed text-muted-ink">
            Plan every rupee from the engagement to the homecoming. Per-plate prices, hotel &quot;++&quot;, both families&apos;
            share and every advance payment, in one happy place. We&apos;ll email you before anything is due.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className="inline-flex min-h-12 items-center rounded-full bg-kandyan-red px-7 text-[17px] font-bold text-white">
              Start planning free
            </Link>
          </div>
        </section>
        <div className="w-full max-w-[460px] flex-[1_1_320px]">
          <Image
            src="/images/hero-poruwa.webp"
            alt="A Kandyan bride and groom on a decorated Poruwa, with Mate the little elephant"
            width={895}
            height={1120}
            priority
            sizes="(min-width: 768px) 460px, 100vw"
            className="rounded-arch h-auto w-full bg-ivory [animation:pop-in_900ms_var(--ease-out-soft)_250ms_both]"
          />
        </div>
      </main>
    </div>
  );
}
