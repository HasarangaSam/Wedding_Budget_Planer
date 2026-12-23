"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * "How it works": four short scenes in a phone frame (add → ring fills → reminder → receipt).
 * Pure CSS/SVG animation, remounted per step so each scene plays from the start. It only plays
 * while on screen, pauses on hover/focus or with the Pause button, and never auto-plays for
 * people who prefer less motion (they tap the steps; each scene then shows its end state).
 */
const STEPS = [
  { title: "Add an expense", text: "Type “50k”, tap a category, save. Lakhs and thousands just work." },
  { title: "Watch the ring fill", text: "Every payment moves your budget ring and the category bar. No formulas." },
  { title: "Get a friendly reminder", text: "An email 7 days and 1 day before a payment is due. Mark it paid from the email." },
  { title: "Snap the receipt", text: "A photo of the receipt or bank slip, kept privately with the payment." },
];
const STEP_MS = 5200;

/** `[animation:…]` shorthand with a delay, so scenes read top to bottom like a timeline. */
const at = (name: string, ms: number, dur = 420) => ({ animation: `${name} ${dur}ms var(--ease-out-soft) ${ms}ms both` });

function AddScene() {
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <b className="font-display text-[22px] text-kandyan-red">Add an expense</b>
      <div className="rounded-2xl border-2 border-antique-gold bg-white px-3 py-2.5">
        <span className="text-[11px] font-bold text-muted-ink">How much?</span>
        <div className="flex items-baseline gap-1 font-display text-[30px] font-bold leading-none text-ink">
          <span className="text-[18px] text-muted-ink">Rs.</span>
          <span style={at("fade-in", 400, 80)}>5</span>
          <span style={at("fade-in", 750, 80)}>0</span>
          <span style={at("fade-in", 1100, 80)}>k</span>
          <span className="ml-0.5 h-7 w-0.5 self-center bg-antique-gold [animation:fade-in_500ms_steps(2)_infinite_alternate]" />
        </div>
        <span className="mt-1 block text-[12px] font-bold text-green-ink" style={at("rise", 1300)}>
          = Rs. 50,000 · half a lakh
        </span>
      </div>
      <span className="text-[11px] font-bold text-muted-ink">For what?</span>
      <div className="flex flex-wrap gap-1.5 text-[12px] font-bold">
        <span className="rounded-full border-2 border-gold-line bg-white px-2.5 py-1">Venue</span>
        <span className="relative rounded-full border-2 border-gold-line bg-white px-2.5 py-1">
          Décor &amp; Poruwa
          <span className="absolute inset-[-2px] rounded-full bg-kandyan-red px-2.5 py-1 text-white" style={at("pop-in", 1900, 260)}>
            Décor &amp; Poruwa
          </span>
        </span>
        <span className="rounded-full border-2 border-gold-line bg-white px-2.5 py-1">Photography</span>
        <span className="rounded-full border-2 border-gold-line bg-white px-2.5 py-1">Cake</span>
      </div>
      <Tap x="52%" y="47%" delay={1750} />
      <div className="mt-auto flex flex-col gap-2">
        <span className="rounded-full bg-kandyan-red py-2.5 text-center text-[14px] font-extrabold text-white [animation:press_260ms_ease_2900ms_both]">Save expense</span>
        <Tap x="50%" y="89%" delay={2750} />
        <span className="rounded-2xl bg-green-soft px-3 py-2 text-center text-[13px] font-bold text-green-ink" style={at("pop-in", 3200, 360)}>
          Saved! Rs. 50,000 added
        </span>
      </div>
    </div>
  );
}

function RingScene() {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <b className="font-display text-[22px] text-kandyan-red">Home</b>
      <div className="flex items-center gap-3 rounded-2xl border border-gold-line bg-white p-3">
        <div className="relative size-[104px] flex-none">
          <svg viewBox="0 0 110 110" className="size-full" aria-hidden="true">
            <circle cx="55" cy="55" r={r} fill="none" strokeWidth="13" className="stroke-sandal" />
            <circle
              cx="55"
              cy="55"
              r={r}
              fill="none"
              strokeWidth="13"
              strokeLinecap="round"
              transform="rotate(-90 55 55)"
              className="stroke-betel-green"
              style={{ strokeDasharray: `${0.36 * c} ${c}`, ["--from" as string]: `${0.34 * c} ${c}`, animation: "ring-grow 1200ms var(--ease-out-soft) 900ms both" }}
            />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className="grid font-display text-[26px] font-bold">
              <span className="col-start-1 row-start-1 [animation:fade-out_200ms_ease_1300ms_both]">34%</span>
              <span className="col-start-1 row-start-1" style={at("fade-in", 1450, 200)}>
                36%
              </span>
            </span>
            <span className="text-[11px] font-semibold text-muted-ink">paid</span>
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5 text-[12px]">
          <span className="font-bold text-muted-ink">Paid so far</span>
          <b className="font-display text-[19px] leading-tight">Rs. 17.8 lakhs</b>
          <span className="text-muted-ink">of Rs. 50 lakhs</span>
          <span className="mt-1 w-fit rounded-full bg-green-soft px-2 py-0.5 font-bold text-green-ink" style={at("pop-in", 1600, 320)}>
            + Rs. 50,000
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-gold-line bg-white p-3" style={at("rise", 2200)}>
        <div className="flex items-center justify-between text-[13px]">
          <b>Décor &amp; Poruwa</b>
          <span className="font-bold text-muted-ink">Rs. 1.5L of 4L</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-sandal">
          <div className="h-full w-[38%] rounded-full bg-antique-gold [animation:fill-x_900ms_var(--ease-out-soft)_2600ms_both]" />
        </div>
        <span className="text-[11px] font-bold text-gold-ink">38% paid</span>
      </div>
      <div className="flex items-center gap-2 rounded-2xl border border-gold-line bg-white p-3 text-[12px]" style={at("rise", 3000)}>
        <span className="flex size-9 flex-none flex-col items-center justify-center rounded-xl bg-sandal leading-none">
          <b className="text-[13px]">30</b>
          <span className="text-[9px] font-bold text-muted-ink">DEC</span>
        </span>
        <span className="min-w-0 flex-1">
          <b className="block">Shiran Photography</b>
          <span className="text-muted-ink">Balance · Rs. 150,000</span>
        </span>
      </div>
    </div>
  );
}

function ReminderScene() {
  return (
    <div className="relative flex h-full flex-col bg-[linear-gradient(180deg,#5b1410,#8c1c13_55%,#a8781e)] p-3 text-white">
      <span className="mt-6 text-center font-display text-[46px] font-bold leading-none" style={{ opacity: 0.9 }}>
        7:30
      </span>
      <span className="text-center text-[12px] font-semibold opacity-80">Tuesday, 29 December</span>
      <div className="mt-6 flex gap-2.5 rounded-2xl bg-white/95 p-3 text-ink shadow-lg" style={at("notif-in", 700, 520)}>
        <Image src="/images/mate-bell.png" alt="" width={36} height={36} className="size-9 flex-none" />
        <div className="min-w-0 text-[12px] leading-snug">
          <span className="flex justify-between font-bold text-muted-ink">
            <span>MangalaMate</span>
            <span>now</span>
          </span>
          <b className="block">Rs. 150,000 to Shiran Photography is due tomorrow</b>
          <span className="text-muted-ink">Hi Nimali! Your balance is due on 30 Dec.</span>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-ivory p-3 text-ink shadow-lg" style={at("pop-in", 1900, 460)}>
        <span className="text-[12px] font-bold text-muted-ink">Shiran Photography · Balance</span>
        <b className="font-display text-[24px] leading-none">Rs. 150,000</b>
        <div className="relative flex gap-2 text-[12px] font-bold">
          <span className="relative flex-1 overflow-hidden rounded-full bg-kandyan-red py-2 text-center text-white [animation:press_260ms_ease_3200ms_both]">
            Mark as paid
          </span>
          <span className="flex-1 rounded-full border-2 border-kandyan-red py-1.5 text-center text-kandyan-red">Snooze 3 days</span>
        </div>
        <span className="rounded-xl bg-green-soft px-3 py-2 text-center text-[13px] font-bold text-green-ink" style={at("pop-in", 3600, 360)}>
          It&apos;s paid! 🎉
        </span>
      </div>
      <Tap x="27%" y="80%" delay={3050} light />
    </div>
  );
}

function ReceiptScene() {
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <b className="font-display text-[22px] text-kandyan-red">Add the receipt</b>
      <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl bg-charcoal">
        {/* Viewfinder corners */}
        {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "bottom-3 left-3 border-b-2 border-l-2", "bottom-3 right-3 border-b-2 border-r-2"].map((c) => (
          <span key={c} className={`absolute size-6 rounded-sm border-white/80 ${c}`} />
        ))}
        <div className="w-[64%] rotate-[-3deg] rounded-md bg-white p-3 text-[10px] text-ink shadow-xl" style={at("receipt-in", 300, 700)}>
          <b className="block text-center text-[11px]">SHIRAN PHOTOGRAPHY</b>
          <span className="block text-center text-muted-ink">Kandy · Receipt 0482</span>
          <span className="my-2 block border-t border-dashed border-gold-line-strong" />
          <span className="flex justify-between">
            <span>Wedding balance</span>
            <b>150,000</b>
          </span>
          <span className="flex justify-between text-muted-ink">
            <span>Paid by</span>
            <span>Bank transfer</span>
          </span>
          <span className="my-2 block border-t border-dashed border-gold-line-strong" />
          <span className="flex justify-between font-bold">
            <span>TOTAL Rs.</span>
            <span>150,000.00</span>
          </span>
          <span className="mt-2 block rotate-[-8deg] text-center font-display text-[16px] font-bold text-kandyan-red/80">PAID</span>
        </div>
        <span className="pointer-events-none absolute inset-0 bg-white opacity-0 [animation:flash_500ms_ease-out_1700ms_both]" />
        <span className="absolute bottom-3 left-1/2 size-12 -translate-x-1/2 rounded-full border-4 border-white bg-white/30 [animation:press_260ms_ease_1550ms_both]" />
      </div>
      <div className="flex items-center gap-2.5 rounded-2xl border border-gold-line bg-white p-2.5" style={at("rise", 2400)}>
        <span className="flex h-11 w-9 flex-none items-center justify-center rounded-md bg-sandal text-[8px] font-bold text-muted-ink">IMG</span>
        <span className="min-w-0 flex-1 text-[12px]">
          <b className="block">Shiran Photography · Balance</b>
          <span className="text-muted-ink">Rs. 150,000 · paid 29 Dec</span>
        </span>
        <span className="flex-none rounded-full bg-green-soft px-2 py-1 text-[11px] font-bold text-green-ink" style={at("pop-in", 2900, 320)}>
          ✓ Proof
        </span>
      </div>
    </div>
  );
}

/** A soft ring where a finger "taps". */
function Tap({ x, y, delay, light }: { x: string; y: string; delay: number; light?: boolean }) {
  return (
    <span
      className={`pointer-events-none absolute size-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${light ? "border-white bg-white/30" : "border-antique-gold bg-antique-gold/25"}`}
      style={{ left: x, top: y, animation: `tap 700ms ease-out ${delay}ms both` }}
    />
  );
}

const SCENES = [AddScene, RingScene, ReminderScene, ReceiptScene];

export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false); // hover or keyboard focus inside
  const [visible, setVisible] = useState(false);
  const [calm, setCalm] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCalm(mq.matches);
    update();
    mq.addEventListener("change", update);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    return () => {
      mq.removeEventListener("change", update);
      io.disconnect();
    };
  }, []);

  const playing = visible && !paused && !held && !calm;
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [playing, step]);

  const Scene = SCENES[step];
  return (
    <div
      ref={root}
      className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      <ol className="order-2 flex flex-col gap-2 md:order-1">
        {STEPS.map((s, i) => {
          const on = i === step;
          return (
            <li key={s.title}>
              <button
                type="button"
                aria-current={on ? "step" : undefined}
                onClick={() => setStep(i)}
                className={`relative flex w-full gap-4 overflow-hidden rounded-[22px] border-2 p-4 text-left ${on ? "border-antique-gold bg-white shadow-gold" : "border-transparent hover:bg-white/60"}`}
              >
                <span className={`flex size-10 flex-none items-center justify-center rounded-full font-display text-[20px] font-bold ${on ? "bg-kandyan-red text-white" : "bg-sandal text-kandyan-red"}`}>
                  {i + 1}
                </span>
                <span className="flex flex-col gap-0.5">
                  <b className="text-[18px] text-ink">{s.title}</b>
                  <span className={`text-[15px] text-muted-ink ${on ? "" : "max-md:hidden"}`}>{s.text}</span>
                </span>
                {on && playing && (
                  <span
                    key={step}
                    aria-hidden="true"
                    className="absolute inset-x-4 bottom-1.5 h-1 rounded-full bg-antique-gold/70"
                    style={{ animation: `fill-x ${STEP_MS}ms linear both` }}
                  />
                )}
              </button>
            </li>
          );
        })}
        <li className="pl-4">
          <button type="button" onClick={() => setPaused((p) => !p)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-muted-ink underline-offset-4 hover:underline" hidden={calm}>
            {paused ? "▶ Play the demo" : "❚❚ Pause the demo"}
          </button>
        </li>
      </ol>

      {/* The phone. Decorative: the steps above say the same thing in words. */}
      <div aria-hidden="true" className="order-1 mx-auto md:order-2">
        <div className="relative h-[540px] w-[290px] rounded-[44px] border-[10px] border-ink bg-ink shadow-[0_30px_60px_-30px_rgb(43_26_18/0.6)]">
          <span className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-ink" />
          <div key={step} className="relative h-full overflow-hidden rounded-[34px] bg-ivory pt-6 [animation:fade-in_260ms_ease_both]">
            <Scene />
          </div>
        </div>
      </div>
    </div>
  );
}
