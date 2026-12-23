import type { Metadata } from "next";
import Image from "next/image";
import { SignOutButton } from "@/components/app/SignOutButton";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { Logo } from "@/components/kandyan/Logo";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Let's set up your wedding" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const firstName = user.firstName || user.name?.split(" ")[0];
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 px-5 py-5">
        <Logo href="/home" />
        <SignOutButton />
      </header>
      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-wrap items-center justify-center gap-8 px-5 pb-16 sm:gap-10">
        <div className="w-full max-w-[200px] flex-[0_1_200px] sm:max-w-[340px] sm:flex-[0_1_340px]">
          <div className="rounded-arch relative aspect-[4/5] w-full overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold">
            <Image src="/images/mate-till.webp" alt="Mate the elephant holding a gold money box" fill priority sizes="340px" className="object-contain object-bottom p-3" />
          </div>
        </div>
        <section className="flex max-w-[460px] flex-[1_1_320px] flex-col gap-4">
          <h1 className="text-[40px] leading-tight">Ayubowan{firstName ? `, ${firstName}` : ""}!</h1>
          <p className="text-lg leading-relaxed text-muted-ink">
            The 5-step setup (names, date, wedding style, total budget and who&apos;s paying) arrives in Phase 1.
          </p>
          <p className="rounded-2xl bg-gold-soft p-4 text-sm leading-relaxed text-gold-ink">
            For now, developers can load the demo wedding with <code className="font-bold">pnpm seed --email {user.email}</code>, then open{" "}
            <a href="/home" className="font-bold underline">your plan</a>.
          </p>
        </section>
      </main>
    </div>
  );
}
