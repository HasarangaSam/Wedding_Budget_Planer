import Link from "next/link";
import { Logo } from "@/components/kandyan/Logo";

const NAV = [
  { href: "/#try", label: "Try it" },
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#reminders", label: "Reminders" },
  { href: "/#faq", label: "Questions" },
];

/** Landing, privacy and terms header. Sticks to the top; nav links show from tablet width. */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-gold-line bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Logo />
        <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-muted-ink no-underline hover:text-kandyan-red">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-none items-center gap-1 sm:gap-2">
          {signedIn ? (
            <Link href="/home" className="inline-flex min-h-11 items-center rounded-full bg-kandyan-red px-5 font-bold text-white no-underline">
              Open my wedding
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className="inline-flex min-h-11 items-center rounded-full px-3 font-bold text-kandyan-red no-underline sm:px-4">
                Sign in
              </Link>
              <Link href="/register" className="inline-flex min-h-11 items-center rounded-full bg-kandyan-red px-4 font-bold text-white no-underline sm:px-5">
                Start free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
