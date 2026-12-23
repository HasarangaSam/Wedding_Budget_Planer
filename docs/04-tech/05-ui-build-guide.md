# 04.5 · UI Build Guide: from the design canvas to React

> How to turn the approved Kandyan Magul design ([03-design.md](../03-design.md), source in [design/canvas/](../../design/canvas/)) into Tailwind + React components that look the same, feel playful, and work well on a phone.

---

## 1. Ground rules

1. **Mobile first.** Write the phone layout first (390 px), then add `sm:` / `md:` / `lg:` changes. Test every screen at 360, 390, 768 and 1280 px.
2. **One responsive web app.** No separate mobile pages, no bottom tab bar. The header has the logo, an always-visible **"+ Add"** button, and a horizontally scrollable tab row (Home · Budget · Venue · Vendors · Payments · Receipts).
3. **Cards, not tables.** Lists are cards or rows that wrap. If something looks like a spreadsheet, redesign it.
4. **Numbers are the hero.** Big Cormorant Garamond numbers with `lining-nums tabular-nums`; ornaments never crowd them.
5. **Touch targets ≥ 44 px**, inputs ≥ 16 px font (stops iOS zooming in), primary actions within thumb reach.
6. **Accessible by default:** real `<button>` and `<a>` elements, `aria-pressed` on chips, labels on every input, visible focus rings (gold, 3 px), colour is never the only signal (late = amber **and** the word "Late").
7. **Copy:** friendly and short. Say "wedding", never "Mangala" on its own. Amounts as "Rs. 150,000".

---

## 2. Design tokens → Tailwind v4

Tailwind v4 reads tokens from CSS. Put them in `app/globals.css`:

```css
@import "tailwindcss";

@theme {
  /* Kandyan Magul palette */
  --color-ivory: #FBF6EC;            /* page background */
  --color-sandal: #F5E9D3;           /* soft panels, skeletons */
  --color-gold-line: #E8D7AE;        /* hairline borders */
  --color-gold-line-strong: #E2CB97;
  --color-gold-deep: #C9A35A;        /* dashed upload borders */
  --color-kandyan-red: #8C1C13;      /* headings, primary buttons */
  --color-ink: #2B1A12;              /* body text */
  --color-muted-ink: #6B5444;        /* secondary text */
  --color-antique-gold: #C9962B;     /* accents, selected ring */
  --color-gold-italic: #A8781E;      /* italic accent words */
  --color-gold-soft: #F8EBCB;
  --color-gold-ink: #6E4A0E;
  --color-betel-green: #2F6B3F;      /* paid */
  --color-green-soft: #E4EFDF;
  --color-green-ink: #23502F;
  --color-amber-soft: #FFF0DC;       /* late / over budget / missing proof */
  --color-amber-ink: #7A4100;
  --color-amber-line: #D98A2B;
  --color-charcoal: #4A3B32;

  /* Type */
  --font-display: "Cormorant Garamond", Georgia, serif;
  --font-sans: "Plus Jakarta Sans", system-ui, sans-serif;

  /* Shape */
  --radius-card: 24px;
  --radius-tile: 22px;
  --radius-arch: 999px 999px 32px 32px;   /* Magul Maduwa arch */
  --shadow-gold: 0 2px 0 var(--color-gold-line);
}

@layer base {
  body { @apply bg-ivory text-ink font-sans antialiased; }
  .num { font-variant-numeric: lining-nums tabular-nums; }
  :focus-visible { outline: 3px solid var(--color-antique-gold); outline-offset: 2px; }
}
```

Usage: `bg-ivory`, `text-kandyan-red`, `border-gold-line`, `font-display`, `rounded-card`, `shadow-gold`.

**Fonts:** load with `next/font/google` in `app/layout.tsx` (self-hosted, no layout shift):

```ts
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["600", "700"], style: ["normal", "italic"], variable: "--font-display" });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans" });
// <html lang="en" className={`${display.variable} ${sans.variable}`}>
```
Sinhala/Tamil (later): add `Noto_Serif_Sinhala`, `Noto_Sans_Sinhala`, `Noto_Sans_Tamil` and switch with `lang`.

---

## 3. Component map (design → code)

| Design element | Component | Notes |
|---|---|---|
| AppHeader (logo, + Add, tabs) | `components/app/AppHeader.tsx` | Tabs = `<nav>` of `<Link>`s, `aria-current="page"`; scroll the active tab into view on phones. "+ Add" opens the `@modal/(.)add` intercepting route. |
| Liyawela band | `components/kandyan/LiyawelaBand.tsx` | SVG `<pattern id="liya" width="48" height="18">`; copy the paths from `design/canvas/Main.dc.html`. `aria-hidden`. |
| Lotus divider | `components/kandyan/LotusDivider.tsx` | 160×20 SVG, centred, `aria-hidden` |
| Arch frame | `components/kandyan/ArchFrame.tsx` | `rounded-[var(--radius-arch)]` + gold outline, wraps hero art |
| Gold ring step numbers | `components/ui/StepRing.tsx` | Onboarding steps |
| Stat tiles (Paid, Still to pay, Late, Missing proof) | `components/ui/StatTile.tsx` | `tone="green" \| "amber" \| "plain"` |
| Budget ring | `components/money/BudgetRing.tsx` | SVG circle with `stroke-dasharray`; text inside is real HTML for screen readers |
| Category card | `components/app/CategoryCard.tsx` | icon, name, `spent / planned`, chunky progress bar, amber when over |
| Amount box | `components/money/AmountField.tsx` (Add expense has its own big version) | Client Component; `inputMode="decimal"`, accepts "50k" / "12.5L", shows "= Rs. 1,250,000 · 12.5 lakhs" underneath. No on-screen keypad (D13) |
| Chips (category, status, payer, filters) | `components/ui/ChipGroup.tsx` | `role="group"`, buttons with `aria-pressed`; horizontally scrollable on phones |
| Proof picker | `components/proof/ProofPicker.tsx` | "Take a photo" (`<input type="file" accept="image/*" capture="environment">`) + "Screenshot or PDF" (`accept="image/*,application/pdf"`); thumbnails with × |
| Proof chip | `components/proof/ProofChip.tsx` | Gold pill with paperclip; amber dashed "Add proof" variant |
| Receipts gallery + viewer | `components/proof/ReceiptGallery.tsx`, `ReceiptViewer.tsx` | Grid `repeat(auto-fill, minmax(150px, 1fr))`; viewer is a side panel on desktop, a full-screen sheet on phones |
| Vendor payment stepper | `components/app/VendorStepper.tsx` | Vertical dots: paid (green ✓), due (red ring), later (grey) |
| Payment row | `components/app/PaymentRow.tsx` | Wraps on narrow screens; "Mark paid" button with optimistic update |
| Venue calculator | `app/(app)/w/[id]/venue/VenueCalculator.tsx` | Client Component: plate price, guests slider, "++" switch, live total via `lib/venue.ts` |
| Mate the elephant | `components/marketing/Mate.tsx` | `next/image` of Step 4 art; used in empty states and celebrations |

**Server vs client:** pages, cards, lists and totals are Server Components. Mark only these as `"use client"`: AmountField, ChipGroup, ProofPicker, VenueCalculator, guest slider, Mark-paid button, segmented toggles, modal.

---

## 4. Layout patterns (copied from the canvas)

```tsx
// Page shell
<main className="mx-auto w-full max-w-[1200px] px-5 pb-12 pt-6 flex flex-col gap-5">

// Rows that wrap instead of squeezing (the canvas's flex-wrap rule)
<div className="flex flex-wrap gap-4">
  <section className="flex-[1_1_520px] min-w-0">…</section>
  <aside   className="flex-[1_1_320px] min-w-0">…</aside>
</div>

// Card grids that reflow by themselves
<div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">

// Hairline gold card
<div className="rounded-card border border-gold-line bg-white p-5 shadow-gold">
```

Prefer intrinsic layouts (`flex-wrap`, `auto-fill`, `min-w-0`) over many breakpoints; that's how the canvas pages work at both 390 and 1280 px without media queries.

---

## 5. Motion & delight (keep it light)

Things **arrive**, they don't perform: short, soft ease-out, nothing bouncing for attention. Everything lives in `app/globals.css` (Motion section) and is turned off by `prefers-reduced-motion`.

| What | How | Where |
|---|---|---|
| Page change | The new page's blocks rise 12 px in turn (`page-in`, 50 ms apart); the header stays put | `app/(app)/w/[weddingId]/template.tsx` (a template remounts per page; search-param changes don't replay it) |
| Lists and card grids | `stagger`: cards rise one after another, capped at 240 ms so long lists don't drag | Vendors, Budget, Payments, Receipts, Up next, activity feed |
| Cards that are links | `lift`: up 3 px with a soft shadow, only with a mouse (`hover: hover`) | Vendor, category and receipt cards |
| Buttons and pill links | Press to 97 %; colours ease (160 ms) | Global, in `@layer base` |
| Logo | A gold sheen, masked to the letters, sweeps once on load and again on hover | `components/kandyan/Logo.tsx` |
| Mate images | `mate`: pop in, then a slow 6 s float (6 px, 1°) | Auth, onboarding (replays per step), empty and error states |
| Budget ring and progress bars | The ring draws itself (`ring-draw`); bars fill from the left (`fill-in`, clip-path, so the rounded ends stay round) | `BudgetRing`, category and vendor cards |
| Pop-up | Backdrop fades; the card lifts in (`pop-in`, 340 ms) | `components/app/Modal.tsx` |
| Happy moments | "Saved!": the green circle pops, the tick draws itself, and gold, red and green petals burst (`components/ui/Petals.tsx`, CSS only, 0.9 s). "Lovely!" after Mark paid gets a smaller burst | Add expense, Up next |

Rules:
- No animation on numbers that are being read (no counting-up totals). Only shapes move.
- Animate `opacity`, `translate`, `scale` and `clip-path` only (cheap on phones). No blur, no layout-changing properties.
- Respect `prefers-reduced-motion`: everything becomes instant and the float stops.
- **No React `<ViewTransition>` for page changes (tried 2026-12-23):** in WebKit (Safari on iPhones) it left link navigations stuck in the Playwright phone test. Try again when WebKit's support matures, and only if the phone test passes.
- Later (Phase 5): the animated "how it works" on the landing page; milestone celebrations reuse `Petals`.

---

## 6. Images (from Step 4)

| Slot | File | Size | Where |
|---|---|---|---|
| H1 hero | `public/images/hero-poruwa.webp` | 895×1120 | Landing hero inside ArchFrame |
| M1 | `public/images/mate-wave.webp` | 895×1120, transparent | Landing final call to action (red band) |
| M2 | `public/images/mate-till.webp` | 895×1120, transparent | Onboarding |
| M3 | `public/images/mate-bell.png` | 176×176, ivory background | Reminder email header (hosted at a public URL for email) |
| E1–E4 | `public/images/mate-receipts.webp`, `mate-celebrate.webp`, `mate-oops.webp`, `mate-start.webp` | 800×800, transparent | Receipts empty state, celebrations, 404/error, empty budget |
| S1 | `public/og-image.jpg` | 1200×630 | Open Graph / WhatsApp link preview (`metadata.openGraph`) |

The finished files are in [design/images/](../../design/images/). Prompts and export rules: [05-ai-image-prompts.md](../05-ai-image-prompts.md). These are public marketing images, so they live in `public/`, not in Cloudinary's private receipts storage.

Use `next/image` with `sizes`, `priority` only on the hero, and meaningful `alt` text ("Kandyan bride and groom on the Poruwa") or `alt=""` for decoration.

---

## 7. Forms

- Server Actions + `useActionState` for pending and error states; disable the submit button while pending.
- Zod schema shared between client hints and server validation (`lib/validation`).
- Amount inputs: `inputMode="decimal"`, accept "12.5L" (see `parseAmount`), show the formatted amount live underneath.
- Dates: native `<input type="date">` (best on phones), styled; show "in 7 days" helper text.
- Keep the user's input when a server error comes back.

---

## 8. Performance budget (phones on 4G)

- Landing page: LCP < 2.5 s, JS < 120 KB gzipped on first load.
- App pages: mostly server-rendered; client JS only for interactive islands.
- Images WebP/AVIF via `next/image`; receipts thumbnails served at 300 px.
- Check with Lighthouse (mobile) in CI on the landing page and dashboard.

---

## 9. Definition of done for a screen

- [ ] Matches the canvas board at 390 px and 1280 px (side-by-side screenshot in the PR)
- [ ] Works with keyboard only; screen reader reads totals correctly
- [ ] Loading skeleton, empty state (with Mate) and error state exist
- [ ] Viewer role sees no edit buttons
- [ ] No horizontal scroll at 360 px (except intended chip/tab rows)
- [ ] Playwright test covers its main action
