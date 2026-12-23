import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { SignOutButton } from "@/components/app/SignOutButton";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { Logo } from "@/components/kandyan/Logo";
import { getMyWeddings } from "@/lib/data/wedding";
import { requireUser } from "@/lib/session";
import { parseTryBudget, TRY_KEY } from "@/lib/try-budget";
import { OnboardingWizard } from "./OnboardingWizard";

export const metadata: Metadata = { title: "Let's set up your wedding" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const firstName = user.firstName || user.name?.split(" ")[0] || "";
  const hasWedding = (await getMyWeddings(user.id)).length > 0;
  const tried = parseTryBudget((await cookies()).get(TRY_KEY)?.value);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-3 px-5 py-5">
        <Logo href="/home" />
        {hasWedding ? (
          <Link href="/home" className="inline-flex min-h-11 items-center font-bold text-kandyan-red underline">
            Back to my plan
          </Link>
        ) : (
          <SignOutButton />
        )}
      </header>
      <OnboardingWizard firstName={firstName} initial={tried} />
    </div>
  );
}
