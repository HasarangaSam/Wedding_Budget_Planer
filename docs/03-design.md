# 03 · Design

> Step 2 of the project. The visual design of MangalaMate: one **responsive web app** (no separate mobile app) that works just as well on a phone as on a laptop.

**Live design canvas:** [MangalaMate Wedding Budget Planner](https://claude.ai/artifact/NRKARzLRarS2W8R4huiGTv) (private to you until you share it)
**Source files (copy):** [`design/canvas/`](../design/canvas/)

---

## 1. What's on the canvas

| Area | Frames | Notes |
|---|---|---|
| **Landing page** | Desktop (1280 px) and the same page on a phone (390 px) | Hero, "Thinks the Sri Lankan way" strip, 6 feature cards, guest-slider demo, how it works, reminders, final call to action, footer |
| **Web app, desktop** | 8 pages | Onboarding · Home dashboard · Budget cards · Add expense · Venue calculator (board only, D15) · Vendor & payment schedule · Payments timeline · Receipts & proof |
| **Web app, phone** | The same 8 pages at 390 px | These are the **same page files** shown in a narrow box, which proves each page reflows rather than being a separate design |
| **Component** | App header | Shared by every app page |
| **Email** | Payment reminder | Sent 7 days before a due date |

### Things you can try in Play mode

- **Home:** "Mark paid" on the *Up next* payments
- **Budget:** event and family filter chips
- **Add expense:** (the board shows an on-screen keypad; the build uses one big amount box instead, see D13) plus category, status (choose "Due later" to see the due date and reminder note), who's paying, **proof attachments** ("Take a photo" / "Screenshot or PDF" add thumbnails; × removes them) and Save
- **Venue calculator:** on the board only. Removed from the app in Phase 3 (D15): the app tracks expenses rather than comparing hotel quotes.
- **Vendor:** paid instalments show their proof chip. "Mark paid" on the 2nd payment updates the progress bar, then "Add proof" attaches a bank screenshot.
- **Receipts:** filter by bank transfers, receipts and contracts, and tap a file to see its details
- **Payments:** switch between Timeline and Calendar, and mark payments paid
- **Header tabs:** move between pages

---

## 2. Look: "Kandyan Magul"

An elegant Sri Lankan wedding look inspired by the **Kandyan bride**: an ivory Osariya, antique gold jewellery, deep Kandyan red, Liyawela vine borders, lotus (Nelum) motifs and arched Magul Maduwa frames. It stays light, friendly and easy to use. The ornaments decorate the edges and never get in the way of the numbers.

### Logo

The logo is the Sinhala word **මංගල** in Kandyan red followed by **Mate** in antique gold, with a small lotus. It's one line (about 5 : 1), so it fits the phone header next to the "Add" button. Original: [design/brand/logo-horizontal-original.webp](../design/brand/logo-horizontal-original.webp) (an earlier stacked version with a vine and an elephant is kept in [design/brand/logo-original.png](../design/brand/logo-original.png)). In the app it's `public/images/logo.webp` (trimmed, transparent), drawn by `components/kandyan/Logo.tsx` at 32 px tall on phones and 40 px on desktop (48–56 px on the welcome and sign-in pages). The tab and home-screen icons (`app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`) use its first letter **ම** on an ivory tile with a gold edge. Its alt text is "MangalaMate".

### Colours

| Token | Hex | Used for |
|---|---|---|
| `ivory` | `#FBF6EC` | Page background (Osariya silk) |
| `white` | `#FFFFFF` | Cards |
| `sandal` | `#F5E9D3` | Soft fills, icon tiles, date chips |
| `gold-line` | `#E8D7AE` | Card hairline borders and edges |
| `gold-line-strong` | `#E2CB97` / `#C9A35A` | Outlined buttons, dashed picture slots |
| `kandyan-red` | `#8C1C13` | Primary buttons, headings, active tabs, Liyawela bands |
| `ink` | `#2B1A12` | Body text |
| `muted-ink` | `#6B5444` | Secondary text (passes 4.5:1 on ivory) |
| `antique-gold` | `#C9962B` | Ornaments: Liyawela pattern, lotus dividers, arch frames, step rings |
| `gold-italic` | `#A8781E` | Italic accent words in large headings only |
| `gold-soft` / `gold-ink` | `#F8EBCB` / `#6E4A0E` | Gold chips |
| `betel-green` | `#2F6B3F` | "Paid", success, progress |
| `green-soft` / `green-ink` | `#E4EFDF` / `#23502F` | Paid chips |
| `amber-soft` / `amber-ink` | `#FFF0DC` / `#7A4100` | Over budget and late, **never red** (red is the brand colour, not a warning) |
| `charcoal` | `#4A3B32` | Third series colour (the couple's share) |

### Type

| Role | Font | Notes |
|---|---|---|
| Display, headings, big money numbers | **Cormorant Garamond** 700 (and italic 600 for accent words) | Elegant wedding-invitation serif. Lining figures always (set once on `html` with `font-feature-settings: "lnum" 1`, D21), so a "1" never reads as an "I". |
| Body, buttons, labels, inputs | **Plus Jakarta Sans** 400–800 | Clear and friendly at small sizes |

Both fonts are free on Google Fonts. For Sinhala and Tamil later, pair them with **Noto Serif Sinhala** / **Noto Serif Tamil** for headings and **Noto Sans Sinhala** / **Noto Sans Tamil** for body text.

### Kandyan ornaments

| Ornament | Where | How it's built |
|---|---|---|
| **Liyawela band**: a gold scrolling vine on red | Top of the landing page, top of the app header, top and bottom of red landing sections, under the email header | Inline SVG `<pattern>` (48 px repeat) so it stretches to any width |
| **Lotus divider**: a lotus with curled lines either side | Under the hero headline, above "Ready in two minutes" | 160×20 inline SVG in antique gold |
| **Magul Maduwa arch**: a rounded-top frame with a gold double line | Hero illustration, mascot pictures | `border-radius: 999px 999px 32px 32px` + a 2 px gold border or outline with an 8–10 px gap |
| **Gold hairline cards**: like Kandyan jewellery settings | Every card | `border: 1px solid #E8D7AE` + 2 px gold bottom edge |
| **Gold ring step numbers** | "How it works" | Gold circle with an ivory gap and a gold outer ring |

### Shapes and spacing

- Corner radius: **24–28 px** cards, **999 px** pills and buttons, **14–16 px** small tiles, arch tops for pictures
- Spacing scale: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 px
- Touch targets: **44 px minimum** for every button, tab and link
- Icons: simple 2 px stroke line icons (Lucide style). **No emoji.**

### Mascot

**Mate**, a gentle Perahera elephant in a red-and-gold caparison, appears in onboarding, empty states, celebrations and emails.

---

## 3. Responsive rules (how one page works everywhere)

The pages use **fluid layouts**, not separate phone and desktop designs:

1. **Content is centred, max 1200 px wide**, with 20 px side padding.
2. **Cards sit in wrapping rows** (`flex-wrap` with a minimum width of about 340–420 px). On a laptop they sit side by side; on a phone they stack.
3. **Card grids use `auto-fill` / `auto-fit`** (e.g. `minmax(250px, 1fr)`): 4 columns on desktop, 1 on a phone.
4. **The header has two rows:** logo + "Add" button + avatars on top, and a **sideways-scrolling tab row** below. It works at 390 px without a hamburger menu.
5. **Payment rows wrap:** on a phone the "Mark paid" button drops under the text.
6. **Number inputs and money figures** shrink or wrap rather than overflow.
7. **Dialogs** (Add expense) are centred cards up to 560 px wide that fill the width on a phone.

For the build (Step 3), the matching Tailwind breakpoints are `sm 640`, `md 768`, `lg 1024`, `xl 1280`, designed mobile-first.

---

## 4. Screens and key decisions

| Screen | Key decisions |
|---|---|
| **Landing** | Lead with the promise ("Your wedding budget's best mate.") beside a live "Try it" budget: the visitor types their own total and wedding style and the ready-made budget builds itself (D20). Then: spreadsheet vs cards (tabs), the animated how-it-works phone (D18), a reminder email whose buttons respond, the Sri Lankan way (events, families, advances, safety cushion), free & private with the questions, and the red call to action. No all-caps labels above headings; the italic gold accent is kept for the brand tagline only. |
| **Onboarding** | One question per screen, a progress bar, and Mate the mascot speaking. Lakh shortcuts (25L, 35L, 50L, 75L, 1 crore). Ends with "Build our budget" → a filled-in dashboard. |
| **Home** | Budget ring (36% paid), "Left to pay", a warm over-budget nudge with a fix, *Up next* payments with one-tap "Mark paid", who's paying split, milestones, and event cards. |
| **Budget** | 15 category cards with icon, paid / planned and a progress bar, plus a status chip (x% paid · Fully paid · Booked over plan · Nothing paid yet). Filters by event and by family. |
| **Add expense** | Amount first: one big box with the phone's number keyboard, "50k" / "3.5L" shortcuts and a live lakh read-out (no on-screen keypad, D13), chips instead of dropdowns, and due-date reminders explained inline. |
| **Venue calculator** | *Not built (D15).* The board shows a per-plate "++" calculator; the app dropped it to stay focused on expense tracking. |
| **Vendor** | WhatsApp / Call / Email buttons, a contract progress bar, and the payment schedule as a stepper (paid → due → upcoming) with reminders shown. |
| **Payments** | Summary tiles (late · next 30 days · still to pay · missing proof · paid), a month-grouped timeline with late items in amber, and a calendar view. |
| **Receipts & proof** | Upload area (camera on phones, drag-and-drop on desktop), a "paid but missing proof" list, filter chips, a thumbnail gallery (bank-transfer, receipt and PDF styles) and a viewer panel with payment, amount, date, payer, uploader, download and replace. On a phone the viewer stacks under the gallery. |
| **Email** | Subject line says amount, vendor and when. One big payment card, "Mark as paid" / "Snooze 3 days" buttons, "also coming up", progress, and unsubscribe / preferences links. |

### Demo data used in the designs

Nimali & Kasun · wedding 14 May 2027 (Poruwa at 10:42 AM) · homecoming 16 May in Kandy · budget **Rs. 5,000,000 (50 lakhs)** · 320 guests · Lotus Grand Hotel Rs. 5,200 per plate ++ (10% service charge, 18% tax as examples) · paid so far Rs. 1,780,000. All vendor names are made up.

---

## 5. Picture slots (filled in Step 4)

**Filled on 23 Dec 2026** with the generated art (files in [design/images/](../design/images/), prompts in [05-ai-image-prompts.md](05-ai-image-prompts.md)). The landing hero, the waving Mate, Mate with the till box and the email bell are now on the canvas. Empty-state art and the social share image are saved for the build.

| ID | Where | What |
|---|---|---|
| **H1** | Landing hero (4:5, inside the arch) | Kandyan bride and groom on the Poruwa with Mate the Perahera elephant, inside a gold arch |
| **M1** | Landing final call to action (4:5, on the red band) | Mate in Perahera dress, waving |
| **M2** | Onboarding (4:5 arch) | Mate holding a gold till box |
| **M3** | Reminder email (88 px square) | Mate with a temple bell |

To place an image: drop it on the slot on the canvas, or select the slot and paste.

---

## 6. Changes from the plan

- **Navigation:** the plan described a phone bottom bar and a desktop sidebar. Because this is one responsive web app, the design uses a **header with an always-visible "Add" button and scrollable tabs** at every size. The plan has been updated.
- **"Vendors" has its own tab** instead of being hidden under "More".
- **Receipts & proof** was added after the first review: proof uploads in Add expense, proof chips on vendor instalments, a missing-proof tile on Payments, and a new Receipts tab and page.

## 7. Open points for your review

1. Colours and fonts: happy with the Kandyan Magul look (ivory, gold, Kandyan red, Cormorant Garamond)?
2. Mascot "Mate" the elephant: keep it?
3. Anything missing from the screens (e.g. Events page, Gifts received, Settings / reminder preferences)? These can be designed now or during the build.
