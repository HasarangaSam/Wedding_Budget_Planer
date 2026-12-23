import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { LotusDivider } from "@/components/kandyan/LotusDivider";
import { getSession } from "@/lib/session";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Privacy and terms: readable prose, one column, the same header and footer as the landing page. */
export async function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro: string; children: React.ReactNode }) {
  const signedIn = Boolean(await getSession());
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <SiteHeader signedIn={signedIn} />
      <main className="page-in mx-auto flex w-full max-w-[720px] flex-col gap-5 px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-[40px] leading-tight sm:text-[52px]">{title}</h1>
        <LotusDivider />
        <p className="text-[18px] leading-relaxed text-muted-ink">{intro}</p>
        <p className="text-sm font-bold text-gold-ink">Last updated {updated}</p>
        <div className="flex flex-col gap-4 text-[17px] leading-relaxed [&_h2]:mt-6 [&_h2]:text-[28px] [&_h2]:leading-tight [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
