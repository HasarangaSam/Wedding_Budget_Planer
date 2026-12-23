import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { LotusDivider } from "@/components/kandyan/LotusDivider";
import { Logo } from "@/components/kandyan/Logo";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage(props: PageProps<"/sign-in">) {
  const { next } = await props.searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  if (await getSession()) redirect(target);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <header className="mx-auto w-full max-w-[1200px] px-5 py-5">
        <Logo size="lg" />
      </header>
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-wrap items-center justify-center gap-8 px-5 pb-16 sm:gap-10">
        <div className="w-full max-w-[180px] flex-[0_1_180px] sm:max-w-[300px] sm:flex-[0_1_300px]">
          <div className="rounded-arch relative aspect-[4/5] w-full overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold">
            <Image
              src="/images/mate-wave.webp"
              alt="Mate the elephant waving hello"
              fill
              priority
              sizes="300px"
              className="object-contain object-bottom p-3"
            />
          </div>
        </div>
        <section className="flex w-full max-w-[440px] flex-[1_1_360px] flex-col gap-5">
          <div className="flex flex-col gap-3">
            <h1 className="text-[40px] leading-tight">Welcome back to your wedding plan</h1>
            <LotusDivider />
            <p className="text-[17px] leading-relaxed text-muted-ink">
              No password needed. We&apos;ll email you a link that signs you straight in.
            </p>
          </div>
          <SignInForm next={target} googleEnabled={googleEnabled} />
        </section>
      </main>
    </div>
  );
}
