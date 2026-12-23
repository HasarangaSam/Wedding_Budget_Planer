import Image from "next/image";
import Link from "next/link";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { LotusDivider } from "@/components/kandyan/LotusDivider";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { getSession } from "@/lib/session";

const SRI_LANKAN = ["Type “12.5L” for lakhs", "Bride’s side · Groom’s side", "Engagement → Homecoming", "Poruwa, church, Nikah, Hindu", "Advances and balances", "Bank-slip screenshots"];

const FEATURES = [
  { icon: "flower", title: "Cards, not cells", text: "Every category is a card with one big number and a bar. See what’s paid at a glance, no spreadsheet skills needed." },
  { icon: "hand", title: "Advances and balances", text: "Book a vendor and add the advance, the 2nd payment and the balance with their dates. We keep track of what’s next." },
  { icon: "camera", title: "Receipts & bank slips", text: "Snap the receipt or a screenshot of the bank transfer. It stays private, right next to the payment it proves." },
  { icon: "letter", title: "Email reminders", text: "A friendly email 7 days and 1 day before a payment is due, and a nudge if it’s late. Mark it paid from the email." },
  { icon: "ring", title: "Two families, one budget", text: "Tag who’s paying: bride’s side, groom’s side or the two of you. Invite parents to see it too, or to help." },
  { icon: "lamp", title: "Every event", text: "Engagement, Poruwa, church, Nikah, homecoming. Give each one a date and see what it costs." },
];

const FAQ = [
  { q: "Is it really free?", a: "Yes. MangalaMate is free for couples. There are no ads and we never pass your details to vendors." },
  { q: "Do I need to install an app?", a: "No. It’s a website that works on any phone, tablet or computer. Open it in your browser and you’re in." },
  { q: "Who can see our receipts?", a: "Only the people you invite to your wedding. Receipts are stored as private files and every photo is checked against your wedding before it’s shown." },
  { q: "Can our parents join?", a: "Yes. Invite them by email. Choose “Can view” so they can follow along, or “Can edit” if they’re paying vendors too. Each person picks which emails they get." },
  { q: "We’re having a church (or Nikah, or Hindu) ceremony. Does it fit?", a: "Yes. The events are yours to name and date: engagement, Poruwa, church, Nikah, homecoming or anything else." },
  { q: "Can we take our data with us?", a: "Yes. The owner can download every expense as a spreadsheet (CSV) at any time, and delete the whole wedding when you’re done." },
];

export default async function LandingPage() {
  const signedIn = Boolean(await getSession());
  const start = signedIn ? { href: "/home", label: "Open my wedding" } : { href: "/register", label: "Start planning free" };

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <LiyawelaBand />
      <SiteHeader signedIn={signedIn} />

      <main className="flex flex-col">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-[1200px] items-center gap-10 px-4 pt-8 pb-16 sm:px-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:pt-14 md:pb-24">
          <div className="page-in flex min-w-0 flex-col gap-5">
            <span className="w-fit rounded-full bg-gold-soft px-4 py-1.5 text-sm font-bold text-gold-ink">Ayubowan! Made for Sri Lankan weddings</span>
            <h1 className="text-[46px] leading-[1.02] sm:text-[66px]">
              Your wedding budget&apos;s <i className="text-gold-italic">best mate.</i>
            </h1>
            <LotusDivider />
            <p className="max-w-[540px] text-[18px] leading-relaxed text-muted-ink sm:text-[19px]">
              Plan every rupee from the engagement to the homecoming. Vendor advances, both families&apos; share, receipts and bank slips, in one
              happy place. We&apos;ll email you before anything is due.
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

          <div className="relative mx-auto w-full max-w-[440px] px-4 sm:px-8">
            <div className="rounded-arch relative aspect-[4/5] w-full overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold [animation:pop-in_900ms_var(--ease-out-soft)_200ms_both]">
              <Image
                src="/images/hero-poruwa.webp"
                alt="A Kandyan bride and groom on a decorated Poruwa, with Mate the little elephant"
                fill
                loading="eager"
                sizes="(min-width: 768px) 440px, 90vw"
                className="object-cover"
              />
            </div>
            {/* Floating cards: a peek at the app. Demo figures, not anyone's real wedding. */}
            <div aria-hidden="true" className="absolute -left-1 bottom-8 flex items-center gap-3 rounded-[20px] border border-gold-line bg-white p-3 pr-4 shadow-[0_18px_40px_-20px_rgb(110_74_14/0.55)] [animation:pop-in_700ms_var(--ease-spring)_900ms_both] sm:-left-4">
              <svg viewBox="0 0 60 60" className="size-14 flex-none">
                <circle cx="30" cy="30" r="24" fill="none" strokeWidth="8" className="stroke-sandal" />
                <circle cx="30" cy="30" r="24" fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${0.36 * 150.8} 150.8`} transform="rotate(-90 30 30)" className="stroke-betel-green [animation:ring-draw_1.2s_var(--ease-out-soft)_1.2s_both]" />
                <text x="30" y="35" textAnchor="middle" className="fill-ink font-display text-[15px] font-bold">
                  36%
                </text>
              </svg>
              <span className="flex flex-col leading-tight">
                <span className="text-[12px] font-bold text-muted-ink">Paid so far</span>
                <b className="font-display text-[20px]">Rs. 17.8 lakhs</b>
                <span className="text-[12px] text-muted-ink">of Rs. 50 lakhs</span>
              </span>
            </div>
            <div aria-hidden="true" className="absolute -right-1 top-10 flex max-w-[210px] gap-2 rounded-[18px] border border-gold-line bg-white p-2.5 shadow-[0_18px_40px_-20px_rgb(110_74_14/0.55)] [animation:pop-in_700ms_var(--ease-spring)_1300ms_both] sm:-right-4">
              <Image src="/images/mate-bell.png" alt="" width={34} height={34} className="size-[34px] flex-none" />
              <span className="text-[12px] leading-snug">
                <b className="block text-kandyan-red">In 6 days</b>
                Rs. 150,000 balance to Shiran Photography
              </span>
            </div>
          </div>
        </section>

        {/* Sri Lankan proof points */}
        <section aria-labelledby="sl" className="border-y border-gold-line bg-gold-soft/60">
          <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-4 px-4 py-8 sm:px-6">
            <h2 id="sl" className="text-center text-[26px] sm:text-[30px]">
              Thinks the Sri Lankan way
            </h2>
            <ul className="stagger flex flex-wrap justify-center gap-2">
              {SRI_LANKAN.map((t) => (
                <li key={t} className="rounded-full border border-gold-line-strong bg-white px-4 py-2 text-[15px] font-bold text-gold-ink">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-h" className="mx-auto w-full max-w-[1200px] scroll-mt-20 px-4 py-16 sm:px-6 md:py-24">
          <div className="reveal mx-auto mb-10 flex max-w-[640px] flex-col items-center gap-3 text-center">
            <span className="text-sm font-extrabold tracking-[0.12em] text-gold-ink uppercase">Not another spreadsheet</span>
            <h2 id="features-h" className="text-[36px] leading-tight sm:text-[46px]">
              Everything your wedding budget needs, <i className="text-gold-italic">nothing it doesn&apos;t.</i>
            </h2>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <li key={f.title} className="reveal lift flex flex-col gap-3 rounded-card border border-gold-line bg-white p-6 shadow-gold">
                <CategoryIcon icon={f.icon} index={i} size={52} />
                <h3 className="text-[24px] leading-tight text-ink">{f.title}</h3>
                <p className="text-[16px] leading-relaxed text-muted-ink">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works (animated) */}
        <section id="how" aria-labelledby="how-h" className="scroll-mt-16 bg-sandal/70 py-16 md:py-24">
          <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
            <div className="reveal mb-10 flex flex-col items-center gap-3 text-center">
              <span className="text-sm font-extrabold tracking-[0.12em] text-gold-ink uppercase">How it works</span>
              <h2 id="how-h" className="text-[36px] leading-tight sm:text-[46px]">
                From a <i className="text-gold-italic">50k advance</i> to a safe receipt
              </h2>
            </div>
            <HowItWorks />
          </div>
        </section>

        {/* Ready in two minutes */}
        <section aria-labelledby="ready" className="mx-auto w-full max-w-[1200px] px-4 py-16 sm:px-6 md:py-24">
          <h2 id="ready" className="reveal mb-10 text-center text-[36px] sm:text-[46px]">
            Ready in two minutes
          </h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {[
              { t: "Tell us about your day", d: "Your names, the date, your events and a rough budget. Lakhs are fine." },
              { t: "Get a ready-made budget", d: "We split it across Sri Lankan wedding categories. Change anything with a tap." },
              { t: "Add, pay, celebrate", d: "Log payments in seconds, get reminded on time, and enjoy a little confetti." },
            ].map((s, i) => (
              <li key={s.t} className="reveal flex gap-4 rounded-card border border-gold-line bg-white p-6">
                <span className="flex size-12 flex-none items-center justify-center rounded-full bg-kandyan-red font-display text-[24px] font-bold text-white">{i + 1}</span>
                <span className="flex flex-col gap-1">
                  <h3 className="text-[22px] leading-tight text-ink">{s.t}</h3>
                  <span className="text-[16px] leading-relaxed text-muted-ink">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Reminders */}
        <section id="reminders" aria-labelledby="rem" className="scroll-mt-16 border-y border-gold-line bg-white py-16 md:py-24">
          <div className="mx-auto grid w-full max-w-[1100px] items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
            <div className="reveal flex flex-col gap-5">
              <h2 id="rem" className="text-[36px] leading-tight sm:text-[46px]">
                Never miss an advance <i className="text-gold-italic">or a balance</i> again.
              </h2>
              <ul className="flex flex-col gap-3 text-[17px]">
                {[
                  "7 days and 1 day before, around 7:30 in the morning",
                  "On Sundays, a short look at the week ahead",
                  "Your partner and parents choose what they get",
                  "“Mark as paid” straight from the email",
                  "At most one email a day. Never at night",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span aria-hidden="true" className="mt-0.5 flex size-6 flex-none items-center justify-center rounded-full bg-green-soft text-[13px] font-bold text-green-ink">
                      ✓
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div aria-hidden="true" className="reveal mx-auto w-full max-w-[460px] overflow-hidden rounded-card border border-gold-line bg-ivory shadow-[0_30px_60px_-34px_rgb(110_74_14/0.6)]">
              <div className="flex items-center gap-3 border-b border-gold-line bg-white px-4 py-3">
                <Image src="/images/mate-bell.png" alt="" width={40} height={40} className="size-10" />
                <span className="min-w-0 text-[13px] leading-tight">
                  <b className="block">MangalaMate</b>
                  <span className="text-muted-ink">to Nimali, Kasun · 7:30 AM</span>
                </span>
              </div>
              <div className="flex flex-col gap-3 p-5">
                <b className="text-[17px] leading-snug">Rs. 150,000 to Shiran Photography is due in 7 days</b>
                <span className="h-1.5 rounded-full bg-[linear-gradient(90deg,var(--color-kandyan-red),var(--color-antique-gold))]" />
                <span className="text-[15px] text-muted-ink">Hi Nimali! Your balance for photography is due on 30 Dec. You&apos;ve already paid Rs. 250,000.</span>
                <div className="rounded-2xl border border-gold-line bg-white p-4">
                  <span className="text-[13px] font-bold text-muted-ink">Shiran Photography · Balance</span>
                  <b className="block font-display text-[28px]">Rs. 150,000</b>
                  <div className="mt-2 flex gap-2 text-[14px] font-bold">
                    <span className="flex-1 rounded-full bg-kandyan-red py-2.5 text-center text-white">Mark as paid</span>
                    <span className="flex-1 rounded-full border-2 border-kandyan-red py-2 text-center text-kandyan-red">Snooze 3 days</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Free and private */}
        <section aria-labelledby="private" className="mx-auto w-full max-w-[1100px] px-4 py-16 sm:px-6 md:py-24">
          <div className="reveal grid items-center gap-8 rounded-[32px] border-2 border-gold-line bg-gold-soft/50 p-6 sm:p-10 md:grid-cols-[auto_minmax(0,1fr)]">
            <div className="relative mx-auto size-40 overflow-hidden rounded-t-full border-2 border-antique-gold bg-sandal sm:size-48">
              <Image src="/images/mate-receipts.webp" alt="Mate the elephant keeping receipts safe" fill sizes="192px" className="object-contain object-bottom p-2" />
            </div>
            <div className="flex flex-col gap-4">
              <h2 id="private" className="text-[32px] leading-tight sm:text-[40px]">
                Free, and <i className="text-gold-italic">private</i>
              </h2>
              <ul className="grid gap-3 text-[16px] sm:grid-cols-2">
                {[
                  ["No ads, no selling", "Your budget isn’t shared with vendors or anyone else."],
                  ["Private receipts", "Only people in your wedding can open them."],
                  ["Take it with you", "Download every expense as a spreadsheet."],
                  ["Delete anytime", "Remove the wedding and its receipts for good."],
                ].map(([t, d]) => (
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
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-h" className="mx-auto w-full max-w-[820px] scroll-mt-16 px-4 pb-16 sm:px-6 md:pb-24">
          <h2 id="faq-h" className="reveal mb-6 text-center text-[36px] sm:text-[46px]">
            Questions couples ask
          </h2>
          <div className="flex flex-col gap-2">
            {FAQ.map((f) => (
              <details key={f.q} className="reveal group rounded-[20px] border border-gold-line bg-white">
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
        </section>

        {/* Final call to action */}
        <section aria-labelledby="cta" className="relative overflow-hidden bg-kandyan-red text-white">
          <LiyawelaBand className="opacity-60" />
          <div className="mx-auto grid w-full max-w-[1100px] items-center gap-6 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:py-16">
            <div className="reveal flex flex-col items-start gap-4">
              <h2 id="cta" className="text-[38px] leading-tight text-white sm:text-[50px]">
                Start planning your wedding <i className="text-gold-soft">today.</i>
              </h2>
              <p className="text-[18px] text-white/85">Free for couples. Invite your partner in one tap.</p>
              <Link href={start.href} className="inline-flex min-h-12 items-center rounded-full bg-white px-7 text-[17px] font-extrabold text-kandyan-red no-underline">
                {signedIn ? "Open my wedding" : "Create our wedding budget"}
              </Link>
            </div>
            <div className="relative mx-auto h-[260px] w-[208px] sm:h-[300px] sm:w-[240px]">
              <Image src="/images/mate-wave.webp" alt="Mate the elephant waving" fill sizes="240px" className="mate object-contain object-bottom" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
