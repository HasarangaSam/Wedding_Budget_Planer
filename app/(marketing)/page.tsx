import Image from "next/image";
import Link from "next/link";
import { LiyawelaBand } from "@/components/kandyan/LiyawelaBand";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { Bell, DemoProvider, Phone } from "@/components/marketing/tour/demo";
import { HomeScreen } from "@/components/marketing/tour/screens";
import { Tour } from "@/components/marketing/tour/Tour";
import { getSession } from "@/lib/session";

/**
 * Landing page (D20). One demo wedding runs the whole page: the hero phone, then an eight-step tour
 * in the order couples use MangalaMate (set up, vendors, expenses, reminders, receipts, home,
 * events and families, together). Every phone shares the same state, so what you do in one step
 * shows up in the others. Copy matches what's built.
 */

const MADE_FOR = [
  { title: "Lakhs and crores", text: "Type 12.5L or 1 crore. Amounts read the way you say them, in rupees." },
  { title: "Every kind of wedding", text: "Sinhala Buddhist, Tamil Hindu, Muslim, Christian or mixed. The starting budget fits your traditions." },
  { title: "Nekath to homecoming", text: "The astrologer, the Poruwa, the drummers, the kavili. Categories you'd actually use." },
  { title: "Nothing to install", text: "It's a website that works on any phone, tablet or computer. Open it and you're in." },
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

      <DemoProvider signedIn={signedIn}>
        <main className="flex flex-col">
          {/* Hero: the promise, and the demo wedding's home screen */}
          <section className="relative overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_60%_at_78%_20%,var(--color-gold-soft),transparent)]" />
            <div className="relative mx-auto grid w-full max-w-[1200px] grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 pt-8 pb-14 sm:px-6 md:pt-14 lg:grid-cols-[minmax(0,1fr)_400px] lg:pb-20">
              <div className="page-in flex min-w-0 flex-col gap-5">
                <span className="flex w-fit items-center gap-2 rounded-full bg-gold-soft py-1 pr-4 pl-1 text-sm font-bold text-gold-ink">
                  <Image src="/images/mate-wave.webp" alt="" width={32} height={32} className="size-8 rounded-full bg-white object-contain" loading="eager" />
                  Ayubowan! Made for Sri Lankan weddings
                </span>
                <h1 className="text-[48px] leading-[0.98] sm:text-[72px]">
                  Your wedding budget&apos;s <i className="text-gold-italic">best mate.</i>
                </h1>
                <p className="max-w-[34rem] text-[18px] leading-relaxed text-muted-ink sm:text-[20px]">
                  Every advance, balance and bank slip in one place, from the engagement to the homecoming. Both families, one budget, and an email
                  before anything is due.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href={start.href} className="inline-flex min-h-12 items-center rounded-full bg-kandyan-red px-7 text-[17px] font-bold text-white no-underline">
                    {start.label}
                  </Link>
                  <Link href="#tour" className="inline-flex min-h-12 items-center rounded-full border-2 border-kandyan-red px-6 text-[17px] font-bold text-kandyan-red no-underline">
                    Take the tour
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

              <div className="relative mx-auto w-full max-w-[380px] [animation:pop-in_700ms_var(--ease-out-soft)_120ms_both]">
                <Phone title="Home" label="Demo: Nimali and Kasun's wedding at a glance">
                  <HomeScreen compact />
                </Phone>
                <div
                  aria-hidden="true"
                  className="absolute -top-4 -right-2 left-8 flex items-start gap-2.5 rounded-[18px] border border-gold-line bg-white/95 p-3 shadow-[0_24px_40px_-24px_rgb(43_26_18/0.6)] backdrop-blur sm:-right-10 [animation:notif-in_600ms_var(--ease-spring)_1.1s_both]"
                >
                  <span className="flex size-8 flex-none items-center justify-center rounded-full bg-kandyan-red text-white">
                    <Bell />
                  </span>
                  <span className="text-[13px] leading-snug">
                    <b>MangalaMate · now</b>
                    <br />
                    Rs. 600,000 to Lotus Grand Hotel is due in 7 days.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* The tour: the whole journey, one working demo wedding */}
          <section id="tour" aria-labelledby="tour-h" className="scroll-mt-16 border-t border-gold-line bg-white/60">
            <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
              <div className="mx-auto flex max-w-[44rem] flex-col gap-3 py-12 text-center md:py-16">
                <h2 id="tour-h" className="text-[38px] leading-tight sm:text-[52px]">
                  From the first advance to the homecoming
                </h2>
                <p className="text-[17px] leading-relaxed text-muted-ink sm:text-[18px]">
                  Eight steps, one wedding: Nimali and Kasun&apos;s. Tap anything on the phone. It all works, it all connects, and nothing is saved.
                </p>
              </div>
              <Tour />
            </div>
          </section>

          {/* Made for Sri Lankan weddings */}
          <section aria-labelledby="made" className="border-t border-gold-line bg-sandal/50">
            <div className="mx-auto grid w-full max-w-[1100px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] md:py-20">
              <div className="relative mx-auto w-full max-w-[320px] px-4">
                <div className="rounded-arch relative aspect-[4/5] w-full overflow-hidden bg-sandal outline-2 outline-offset-8 outline-antique-gold">
                  <Image
                    src="/images/hero-poruwa.webp"
                    alt="A Kandyan bride and groom on a decorated Poruwa, with Mate the little elephant"
                    fill
                    sizes="(min-width: 768px) 320px, 80vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-6">
                <h2 id="made" className="text-[36px] leading-tight sm:text-[48px]">
                  Made for Sri Lankan weddings
                </h2>
                <dl className="grid gap-5 sm:grid-cols-2">
                  {MADE_FOR.map((w) => (
                    <div key={w.title} className="flex flex-col gap-1 border-l-4 border-antique-gold pl-4">
                      <dt className="text-[18px] font-extrabold text-ink">{w.title}</dt>
                      <dd className="text-[16px] leading-relaxed text-muted-ink">{w.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>

          {/* Free and private, then questions */}
          <section id="private" aria-labelledby="private-h" className="scroll-mt-16 border-t border-gold-line bg-gold-soft/40">
            <div className="mx-auto grid w-full max-w-[1100px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:py-20">
              <div className="flex flex-col gap-5">
                <div className="relative size-36 overflow-hidden rounded-t-full border-2 border-antique-gold bg-sandal">
                  <Image src="/images/mate-receipts.webp" alt="Mate the elephant keeping receipts safe" fill sizes="144px" className="object-contain object-bottom p-2" />
                </div>
                <h2 id="private-h" className="text-[34px] leading-tight sm:text-[42px]">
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
      </DemoProvider>
      <SiteFooter />
    </div>
  );
}
