import Link from "next/link";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { Logo } from "@/components/kandyan/Logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-gold-line bg-sandal/60">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-2">
          <Logo lazy />
          <span className="text-sm text-muted-ink">Your wedding budget&apos;s best mate. Made with love in Sri Lanka.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-1">
          {[
            { href: "/privacy", label: "Privacy" },
            { href: "/terms", label: "Terms" },
            { href: "/sign-in", label: "Sign in" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold text-muted-ink hover:text-kandyan-red">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <LiyawelaBand />
    </footer>
  );
}
