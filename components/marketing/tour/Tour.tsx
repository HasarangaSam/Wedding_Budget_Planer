"use client";

import { useEffect, useRef, useState } from "react";
import { Phone, StartWithBudget } from "./demo";
import { AddScreen, FamiliesScreen, HomeScreen, ReceiptsScreen, RemindScreen, SetupScreen, TogetherScreen, VendorsScreen } from "./screens";

/**
 * The landing page's walk through a whole wedding, in the order couples use MangalaMate.
 * Desktop: the story scrolls on the left while one phone stays put on the right and follows along.
 * Phones: each step has its own phone under its text. All the phones share one demo wedding.
 */
const STEPS = [
  {
    id: "setup",
    rail: "Set up",
    screen: "Setup",
    title: "Tell us about your wedding",
    text: "Five quick questions: your names, the date, your kind of wedding, your events and your total. You get a budget split the Sri Lankan way, with 5% kept aside as a safety cushion.",
    try: "Change the total or the wedding style.",
    Screen: SetupScreen,
  },
  {
    id: "vendors",
    rail: "Vendors",
    screen: "Vendors",
    title: "Add your vendors and their payment plans",
    text: "The hotel, the photographer, the drummers. Add what you agreed, then each advance, 2nd payment and balance with its date. You always know what's paid and what's left.",
    try: "Switch vendors, or mark a payment paid.",
    Screen: VendorsScreen,
  },
  {
    id: "add",
    rail: "Expenses",
    screen: "Add",
    title: "Add an expense in seconds",
    text: "Type it the way you say it: 50k, 3.5L, 1 crore. Pick what it's for, who's paying and which event. Paid now, or due later with a reminder.",
    try: "Save one. Then look at the steps below.",
    Screen: AddScreen,
  },
  {
    id: "remind",
    rail: "Reminders",
    screen: "Email",
    title: "An email before every payment",
    text: "7 days and 1 day before, on the day, and if it's late. A short look at the week ahead on Sundays. Mark it paid or snooze it straight from the email.",
    try: "Press “Mark as paid” in the email.",
    Screen: RemindScreen,
  },
  {
    id: "proof",
    rail: "Receipts",
    screen: "Receipts",
    title: "Snap the receipt or the bank slip",
    text: "Take a photo of the receipt or keep the bank app screenshot. It's linked to the payment, so you can always show what you paid. We remind you when proof is missing.",
    try: "Add proof.",
    Screen: ReceiptsScreen,
  },
  {
    id: "home",
    rail: "At a glance",
    screen: "Home",
    title: "Your whole wedding at a glance",
    text: "What's paid, what's left and what's next, the moment you open it. If something runs over its plan, move money from the safety cushion with one tap.",
    try: "Fix the overspend.",
    Screen: HomeScreen,
  },
  {
    id: "families",
    rail: "Events & families",
    screen: "Events",
    title: "Every event, both families",
    text: "Engagement, Poruwa day, homecoming: each keeps its own spend. Tag who pays, the bride's side, the groom's side or the two of you, and see each side's share.",
    try: "Everything you added above is counted here.",
    Screen: FamiliesScreen,
  },
  {
    id: "together",
    rail: "Together",
    screen: "People",
    title: "Plan it together",
    text: "Invite your partner, parents or a planner. “Can edit” for people who pay vendors, “Can view” for those who want to follow along. Everyone sees what changed.",
    try: "Invite someone.",
    Screen: TogetherScreen,
  },
] as const;

function HandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
      <path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8a8 8 0 0 0 16 0v-2a2 2 0 0 0-4 0" />
    </svg>
  );
}

export function Tour() {
  const [active, setActive] = useState(0);
  const railRef = useRef<HTMLOListElement>(null);

  // The step crossing the middle of the screen is the one the phone shows.
  useEffect(() => {
    const els = STEPS.map((s) => document.getElementById(`step-${s.id}`)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Keep the current step's chip in view on narrow screens, without moving the page.
  useEffect(() => {
    const rail = railRef.current;
    const chip = rail?.children[active] as HTMLElement | undefined;
    if (rail && chip && rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({ left: chip.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
    }
  }, [active]);

  const Current = STEPS[active].Screen;

  return (
    <div className="relative">
      <nav aria-label="Tour steps" className="sticky top-[57px] z-20 -mx-4 border-y border-gold-line bg-ivory/95 backdrop-blur-md sm:top-[65px] sm:-mx-6">
        <ol ref={railRef} className="no-scrollbar mx-auto flex max-w-[1200px] gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:justify-center">
          {STEPS.map((s, i) => (
            <li key={s.id} className="flex-none">
              <a
                href={`#step-${s.id}`}
                aria-current={i === active ? "step" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-full px-3 text-[14px] font-bold whitespace-nowrap no-underline transition-colors ${
                  i === active ? "bg-kandyan-red text-white" : i < active ? "text-betel-green hover:bg-white" : "text-muted-ink hover:bg-white"
                }`}
              >
                <span
                  className={`flex size-6 items-center justify-center rounded-full text-[12px] ${i === active ? "bg-white text-kandyan-red" : i < active ? "bg-green-soft" : "bg-sandal"}`}
                >
                  {i + 1}
                </span>
                {s.rail}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col">
          {STEPS.map((s, i) => (
            <article
              key={s.id}
              id={`step-${s.id}`}
              data-step={i}
              aria-labelledby={`step-${s.id}-h`}
              className="flex scroll-mt-32 flex-col justify-center gap-4 border-b border-gold-line py-12 last:border-b-0 lg:min-h-[78vh] lg:border-b-0 lg:py-10"
            >
              <span className="flex items-center gap-3 text-[15px] font-bold text-gold-ink">
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-antique-gold font-display text-[19px] text-kandyan-red">{i + 1}</span>
                Step {i + 1} of {STEPS.length}
              </span>
              <h3 id={`step-${s.id}-h`} className="max-w-[16ch] text-[34px] leading-[1.05] sm:text-[46px]">
                {s.title}
              </h3>
              <p className="max-w-[34rem] text-[17px] leading-relaxed text-muted-ink sm:text-[18px]">{s.text}</p>
              <p className="flex w-fit items-center gap-2 rounded-full bg-gold-soft px-3.5 py-2 text-[14px] font-bold text-gold-ink">
                <HandIcon /> Try it: {s.try}
              </p>
              <div className="mt-2 lg:hidden">
                <Phone title={s.screen} label={`Demo: ${s.title}`}>
                  <s.Screen />
                </Phone>
              </div>
              {s.id === "setup" && (
                <div className="flex flex-col items-start gap-1.5">
                  <StartWithBudget />
                  <span className="text-[13px] text-muted-ink">Free. Nothing is saved until you sign up.</span>
                </div>
              )}
            </article>
          ))}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-[136px] h-[min(700px,calc(100vh-156px))] py-2">
            <Phone title={STEPS[active].screen} label={`Demo: ${STEPS[active].title}`} fill>
              <div key={active} className="flex flex-col gap-3" style={{ animation: "fade-in 280ms ease both" }}>
                <Current />
              </div>
            </Phone>
          </div>
        </div>
      </div>
    </div>
  );
}
