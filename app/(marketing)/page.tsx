import Image from "next/image";
import Link from "next/link";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { BudgetPlayground } from "@/components/marketing/BudgetPlayground";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { ReminderDemo } from "@/components/marketing/ReminderDemo";
import { SheetVsCards } from "@/components/marketing/SheetVsCards";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { getSession } from "@/lib/session";

/**
 * Landing page (D20). The hero is the product: visitors type their own budget and watch the
 * ready-made budget build itself. Each later section has one thing to press that answers back
 * (spreadsheet vs cards, the how-it-works phone, a reminder email). Copy matches what's built.
 */

const WAYS = [
  { title: "Every event", text: "Engagement, Poruwa, church, Nikah, homecoming. Each gets its date, venue, guests and its own spend." },
  { title: "Both families", text: "Tag each payment to the bride's side, the groom's side or the two of you, and see who has paid what." },
  { title: "Advances and balances", text: "Add a vendor's advance, 2nd payment and balance with their dates. The next one is always on top." },
  { title: "A safety cushion", text: "5% is kept aside. When the photographer costs more, move it from the cushion with one tap." },
];

const PRIVATE = [
  ["No ads, no vendor spam", "Your budget isn't shared with vendors or anyone else."],
  ["Private receipts", "Only people in your wedding can open them."],
  ["Take it with you", "Download every expense as a spreadsheet."],
  ["Delete anytime", "Remove the wedding and its receipts for good."],
];

const FAQ = [
  { q: "Is it really free?", a: "Yes. MangalaMate is free for couples. There are no ads and we never pass your details to vendors." },
  { q: "Do I need to install an app?", a: "No. It's a website that works on any phone, tablet or computer. Open it in your browser and you're in." },
  { q: "Who can see our receipts?", a: "Only the people you invite to your wedding. Receipts are stored as private files and every photo is checked against your wedding before it's shown." },
  { q: "Can our parents join?", a: "Yes. Invite them by email. Choose “Can view” so they can follow along, or “Can edit” if they're paying vendors too. Each person picks which emails they get." },
  { q: "We're having a church (or Nikah, or Hindu) ceremony. Does it fit?", a: "Yes. Pick your wedding style when you start, and name and date your events: engagement, Poruwa, church, Nikah, homecoming or anything else." },
  { q: "Can we take our data with us?", a: "Yes. The owner can download every expense as a spreadsheet (CSV) at any time, and delete the whole wedding when you're done." },
];

export default async function LandingPage() {
  const signedIn = Boolean(await getSession());
  const start = signedIn ? { href: "/home", label: "Open my wedding" } : { href: "/register", label: "Start planning free" };

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <SiteHeader signedIn={signedIn} />

      <main className="flex flex-col">
        {/* Hero: the promise on the left, the product working on the right */}
        <section id="try" className="relative scroll-mt-16 overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_70%_at_75%_10%,var(--color-gold-soft),transparent)]" />
          <div className="relative mx-auto grid w-full max-w-[1200px] grid-cols-[minmax(0,1fr)] items-start gap-8 px-4 pt-8 pb-14 sm:px-6 md:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-14 lg:pb-24">
            <div className="page-in flex min-w-0 flex-col gap-5 lg:sticky lg:top-28">
              <span className="flex w-fit items-center gap-2 rounded-full bg-gold-soft py-1 pr-4 pl-1 text-sm font-bold text-gold-ink">
                <Image src="/images/mate-wave.webp" alt="" width={32} height={32} className="size-8 rounded-full bg-white object-contain" loading="eager" />
                Ayubowan! Made for Sri Lankan weddings
              </span>
              <h1 className="text-[48px] leading-[0.98] sm:text-[72px]">
                Your wedding budget&apos;s <i className="text-gold-italic">best mate.</i>
              </h1>
              <p className="max-w-[34rem] text-[18px] leading-relaxed text-muted-ink sm:text-[20px]">
                Plan every rupee from the engagement to the homecoming: vendor advances, both families&apos; share, receipts and bank slips. We email you
                before anything is due.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href={start.href} className="inline-flex min-h-12 items-center rounded-full bg-kandyan-red px-7 text-[17px] font-bold text-white no-underline">
                  {start.label}
                </Link>
                <Link href="#how" className="inline-flex min-h-12 items-center rounded-full border-2 border-kandyan-red px-6 text-[17px] font-bold text-kandyan-red no-underline">
                  See how it works
                </Link>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-semibold text-muted-ink">
                {["Free for couples", "No ads, no vendor spam", "Works on any phone"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="text-betel-green">
                      ✓
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="[animation:pop-in_700ms_var(--ease-out-soft)_150ms_both]">
              <BudgetPlayground signedIn={signedIn} />
            </div>
          </div>
        </section>

        {/* Spreadsheet vs cards */}
        <section id="features" aria-labelledby="features-h" className="scroll-mt-16 border-y border-gold-line bg-sandal/60 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-8 px-4 sm:px-6">
            <div className="mx-auto flex max-w-[40rem] flex-col gap-3 text-center">
              <h2 id="features-h" className="text-[36px] leading-tight sm:text-[48px]">
                The same wedding, without the spreadsheet
              </h2>
              <p className="text-[17px] leading-relaxed text-muted-ink">Switch between the two and see which one you&apos;d rather open at 11 at night.</p>
            </div>
            <SheetVsCards />
          </div>
        </section>

        {/* How it works (animated phone) */}
        <section id="how" aria-labelledby="how-h" className="scroll-mt-16 py-14 md:py-20">
          <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
            <div className="mx-auto mb-8 flex max-w-[40rem] flex-col gap-3 text-center">
              <h2 id="how-h" className="text-[36px] leading-tight sm:text-[48px]">
                From a 50k advance to a safe receipt
              </h2>
              <p className="text-[17px] leading-relaxed text-muted-ink">Four steps you&apos;ll do every week. Tap a step to see it.</p>
            </div>
            <HowItWorks />
          </div>
        </section>

        {/* Reminders: an email you can press */}
        <section id="reminders" aria-labelledby="rem" className="scroll-mt-16 border-y border-gold-line bg-white py-14 md:py-20">
          <div className="mx-auto grid w-full max-w-[1100px] items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
            <div className="flex flex-col gap-5">
              <h2 id="rem" className="text-[36px] leading-tight sm:text-[48px]">
                An email before every advance and balance
              </h2>
              <ul className="flex flex-col gap-3 text-[17px]">
                {[
                  "7 days and 1 day before, around 7:30 in the morning",
                  "On Sundays, a short look at the week ahead",
                  "Your partner and parents choose what they get",
                  "At most one email a day, never at night",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span aria-hidden="true" className="mt-0.5 flex size-6 flex-none items-center justify-center rounded-full bg-green-soft text-[13px] font-bold text-green-ink">
                      ✓
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <p className="text-[15px] font-semibold text-gold-ink">Go on, press a button in the email.</p>
            </div>
            <ReminderDemo />
          </div>
        </section>

        {/* The Sri Lankan way */}
        <section aria-labelledby="way" className="mx-auto grid w-full max-w-[1100px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] md:py-20">
          <div className="relative mx-auto w-full max-w-[360px] px-4">
            <div className="rounded-arch relative aspect-[4/5] w-full overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold">
              <Image
                src="/images/hero-poruwa.webp"
                alt="A Kandyan bride and groom on a decorated Poruwa, with Mate the little elephant"
                fill
                sizes="(min-width: 768px) 360px, 80vw"
                className="object-cover"
              />
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <h2 id="way" className="text-[36px] leading-tight sm:text-[48px]">
              Made for the way Sri Lankan weddings are paid for
            </h2>
            <dl className="grid gap-5 sm:grid-cols-2">
              {WAYS.map((w) => (
                <div key={w.title} className="flex flex-col gap-1 border-l-4 border-antique-gold pl-4">
                  <dt className="text-[18px] font-extrabold text-ink">{w.title}</dt>
                  <dd className="text-[16px] leading-relaxed text-muted-ink">{w.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Free and private, then questions */}
        <section aria-labelledby="private" className="border-t border-gold-line bg-gold-soft/50">
          <div className="mx-auto grid w-full max-w-[1100px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:py-20">
            <div className="flex flex-col gap-5">
              <div className="relative size-36 overflow-hidden rounded-t-full border-2 border-antique-gold bg-sandal">
                <Image src="/images/mate-receipts.webp" alt="Mate the elephant keeping receipts safe" fill sizes="144px" className="object-contain object-bottom p-2" />
              </div>
              <h2 id="private" className="text-[34px] leading-tight sm:text-[42px]">
                Free, and private
              </h2>
              <ul className="grid gap-3 text-[16px]">
                {PRIVATE.map(([t, d]) => (
                  <li key={t} className="flex flex-col">
                    <b>{t}</b>
                    <span className="text-muted-ink">{d}</span>
                  </li>
                ))}
              </ul>
              <Link href="/privacy" className="w-fit font-bold text-kandyan-red">
                Read the privacy policy
              </Link>
            </div>
            <div id="faq" className="flex scroll-mt-20 flex-col gap-4">
              <h2 className="text-[34px] leading-tight sm:text-[42px]">Questions couples ask</h2>
              <div className="flex flex-col gap-2">
                {FAQ.map((f) => (
                  <details key={f.q} className="group rounded-[20px] border border-gold-line bg-white open:shadow-gold">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-[17px] font-bold [&::-webkit-details-marker]:hidden">
                      {f.q}
                      <span aria-hidden="true" className="flex size-8 flex-none items-center justify-center rounded-full bg-sandal text-kandyan-red transition-transform group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="px-5 pb-5 text-[16px] leading-relaxed text-muted-ink">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section aria-labelledby="cta" className="relative overflow-hidden bg-kandyan-red text-white">
          <LiyawelaBand className="opacity-60" />
          <div className="mx-auto grid w-full max-w-[1100px] items-center gap-6 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:py-16">
            <div className="flex flex-col items-start gap-4">
              <h2 id="cta" className="text-[38px] leading-tight text-white sm:text-[52px]">
                Start planning your wedding today
              </h2>
              <p className="text-[18px] text-white/85">Free for couples. Ready in two minutes. Invite your partner in one tap.</p>
              <Link href={start.href} className="inline-flex min-h-12 items-center rounded-full bg-white px-7 text-[17px] font-extrabold text-kandyan-red no-underline">
                {signedIn ? "Open my wedding" : "Create our wedding budget"}
              </Link>
            </div>
            <div className="relative mx-auto h-[240px] w-[192px] sm:h-[300px] sm:w-[240px]">
              <Image src="/images/mate-wave.webp" alt="Mate the elephant waving" fill sizes="240px" className="mate object-contain object-bottom" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
