# 02 · Product Plan

> Step 1 of the project. What we are building, for whom, and which features come first.
> Built on the findings in [01-market-research.md](01-market-research.md).

---

## 1. Vision

A wedding budget planner that a Sri Lankan couple **actually enjoys opening**. It shows at a glance how much they've planned, paid and still owe, reminds them by email before every payment, and handles per-plate pricing, the hotel "++", several events and both families' contributions without them having to think about it.

**Not** a spreadsheet. **Not** a vendor marketplace. **Not** a place full of ads.

### Name: MangalaMate (decided)

**MangalaMate**: "Mangala" means *auspicious* and is shared by Sinhala and Tamil, so the name works for every community. "Mate" makes it a friendly companion that plans alongside the couple. (We avoided "Magul" because Magul.lk already uses it.)

- **Written as:** MangalaMate (one word, capital M twice)
- **Short form:** "Mate", as in the mascot saying "Your Mate says: 2 payments this week"
- **Tagline idea:** *"Your wedding budget's best mate."*
- **Domain ideas to check:** mangalamate.lk, mangalamate.com, mangalamate.app

---

## 2. Who it's for

| Person | What they want | What they fear |
|---|---|---|
| **The couple** (main users, 24–35, phone-first) | See the total at a glance, add an expense in seconds, never miss a payment | Overspending, family arguments about money, a boring spreadsheet |
| **Partner** (invited) | Same view, can add expenses too | Not knowing what the other person already paid |
| **Parents / family** (optional viewers) | See what their side is paying for | Too complex an app; they may prefer a PDF or Excel |
| **Wedding planner** (later) | Manage several couples | — |

**Open question for the couple:** is this a private site just for them, or a product other couples can sign up to? The plan below supports **multiple couples with accounts** from day one, which costs little extra and works fine for a single couple too.

---

## 3. Design principles

1. **Cards, not cells.** Every category is a colourful card with an icon, a progress bar and one big number. Tables only appear in the export.
2. **One thumb, one tap.** A responsive web app that feels natural on a phone. The **"+ Add"** button is always in the header and opens a pop-up with one big amount box (the phone shows its number keyboard) and category chips.
3. **Say it like a friend.** "You've paid 62% so far. Nice!" not "Paid/Planned ratio: 0.62".
4. **Small celebrations.** Confetti when a vendor is fully paid, milestone badges ("Venue booked!", "100 days to go").
5. **Calm about money.** Warm colours for over-budget, never alarm red. Always show *what to do*: "Over by Rs. 80,000. Move it from the safety cushion?"
6. **Rupees the Sri Lankan way.** `Rs. 1,250,000` plus `12.5 lakhs` where it helps. Lakhs can be typed in ("12.5L").
7. **Mobile responsive everywhere.** Designed at 390 px first, then tablet (768) and desktop (1280+). No horizontal scrolling, touch targets at least 44 px, works one-handed.
8. **Accessible.** Real buttons and labels, 4.5:1 text contrast, works with screen readers, respects "reduce motion".

---

## 4. Features

Priorities: **MVP** = must have for the couple's first version. **V1** = shortly after. **Later** = nice to have.

### 4.1 Onboarding: "Let's plan your wedding" (MVP)

A friendly 5-step wizard, one question per screen, with a progress bar:

1. Your names (and partner's email to invite, optional)
2. Wedding date (plus nekath time, optional), which starts the countdown
3. Which events? Engagement · Wedding day · Homecoming · Registration · Pre-shoot · custom
4. Wedding style template: Sinhala Buddhist · Tamil Hindu · Muslim · Christian · Mixed · Start blank
5. Total budget (amount box + slider, lakh shortcuts) and rough guest count

The app then **builds a starting budget**: categories from the template, split by the suggested percentages (section 6). The couple sees a filled-in dashboard right away, not an empty screen.

### 4.2 Dashboard: "Home" (MVP)

- **Budget ring:** planned vs paid vs remaining in one colourful donut, with the big number in the middle
- **Countdown:** "142 days to go" with a small illustration
- **Up next:** the next 3 payments due ("Balance to Shiran Photography · Rs. 150,000 · in 6 days")
- **Health message:** "On track" / "Rs. 80,000 over in Décor, tap to fix"
- **Who's paying:** small split bar (Bride's family / Groom's family / Couple)
- **Events strip:** Engagement · Wedding · Homecoming chips, each with its own mini-total

### 4.3 Categories as cards (MVP)

- Grid of cards (2 per row on phone, 3–4 on desktop), each with an icon, name, `paid / planned` and a progress bar
- Tap a card to see its expenses as a friendly list (not a table)
- Edit the planned amount by typing a new amount (e.g. "3.5L"); drag to rebalance between categories (V1)
- Add custom categories with an emoji-free icon picker

### 4.4 Quick-add expense (MVP)

Bottom sheet, three taps for the common case:

- One big amount box (accepts `12.5L` → Rs. 1,250,000; no on-screen keypad, the phone's number keyboard is enough)
- Category chips (most used first)
- Event chip (Wedding / Homecoming / …)
- Status: **Paid** · **Advance paid** · **Due later** (with a due date)
- Who's paying: Bride's side / Groom's side / Couple / Shared
- **Proof:** "Take a photo" (opens the phone camera) or "Screenshot or PDF" (bank app screenshot, e-receipt), with thumbnails you can remove (MVP)
- Optional: vendor, note

### 4.5 Per-plate venue calculator (MVP, the Sri Lankan killer feature)

- Inputs: price per plate, guest count, **"++" toggle** (service charge % and tax % fields, editable, with sensible defaults the couple confirms against their quote), extras (corkage, décor package, room)
- Output: total, with the breakdown in plain words
- **Guest slider what-if:** drag the guest count and watch the total and the overall budget change live. "50 fewer guests saves Rs. 650,000."
- **Compare quotes** side by side: Hotel A nett vs Hotel B ++ (V1)

### 4.6 Vendors and payment schedules (MVP)

- Vendor card: name, category, contact, **one-tap WhatsApp / call / email**
- Contract amount, plus a **payment schedule**: advance → instalments → balance, each with a due date and a paid/unpaid state
- Marking a payment paid is one tap, with confetti when the vendor is fully paid
- Status pill: Enquired · Booked · Fully paid

### 4.6b Receipts & proof (MVP)

Two families paying means everyone wants to *see* what was paid. Every payment can hold proof:

- **Attach:** receipt photos (camera), bank transfer screenshots, deposit slips, e-receipts and PDF contracts. Up to 5 files per payment, images compressed on upload.
- **Where:** in Add expense, on each instalment of a vendor's payment schedule ("Add proof" appears on paid instalments without proof), and on the Receipts page.
- **Receipts page:** a gallery filtered by bank transfers, receipts and contracts, a viewer showing amount, date, who paid and who uploaded, plus download and replace.
- **Missing proof nudge:** "3 paid payments have no proof yet", shown on Receipts and Payments, and in the weekly digest email.
- **Private:** files are stored in Cloudinary as private (authenticated) files. Only members of that wedding can open them: the app checks membership, then hands out a signed link. Never public URLs.
- **Later:** read the amount from the photo automatically and check that it matches the payment.

### 4.7 Payments timeline (MVP)

A vertical timeline (and a month calendar on desktop) of all upcoming and past payments, grouped by month, with overdue items highlighted warmly. This is what the email reminders are built from.

### 4.8 Email reminders (MVP)

See section 7 for the full spec.

### 4.9 Partner and family sharing (MVP: partner, V1: family)

- Invite by email. Roles: **Owner**, **Editor** (partner), **Viewer** (parents)
- Viewer mode can be filtered to one side ("Bride's family sees what they're paying for")
- Activity feed: "Nimali added Rs. 45,000 for invitations" (V1)

### 4.10 Gifts received tracker (V1)

Optional: log cash gifts and envelopes after the wedding and see the **net cost**. Private to the couple by default.

### 4.11 Checklist with Sri Lankan timeline (V1)

A short, tickable list tied to budget items: "Get nekath from the astrologer (12 months before)", "Book the venue", "Order the cake boxes", "Send invitations (6–8 weeks before)". Reminders for tasks use the same email system.

### 4.12 Export and reports (MVP: PDF, V1: Excel)

- Beautiful **PDF summary** to share with parents (by category, event and family)
- **Excel/CSV export** for the spreadsheet lovers
- Data stays after the wedding, and the couple can delete everything at any time

### 4.13 Later

- Sinhala and Tamil languages
- Installable app (PWA) with offline add, synced later
- Receipt reading (photo → amount suggestion, matched to the payment)
- Savings goal ("Save Rs. 75,000 a month until the wedding")
- Push notifications and WhatsApp reminders
- Dark mode
- Planner accounts managing several couples

### Deliberately NOT included

Vendor marketplace, ads, lead generation, paid upgrades in the middle of a task, social feed. These are what users hate about the big apps.

---

## 5. Screens (sitemap)

```
Public
├── /                     Landing page (hero, features, how it works, CTA)
├── /register  /sign-in   Email + password (first & last name)
├── /forgot-password      Reset link by email
└── /invite/[token]       Accept a partner/family invite

App (signed in, mobile bottom nav / desktop sidebar)
├── /onboarding           5-step wizard
├── /home                 Dashboard
├── /budget               Category cards → /budget/[categoryId]
├── /venue                Per-plate calculator + guest slider
├── /vendors              Vendor cards → /vendors/[vendorId] (payment schedule)
├── /payments             Timeline + calendar
├── /receipts             Receipts & proof gallery, missing-proof list
├── /events               Engagement / Wedding / Homecoming budgets
├── /gifts                Gifts received (V1)
├── /checklist            Timeline tasks (V1)
└── /settings             Wedding details, members, reminders, export, delete data
```

**Navigation (one responsive web app, no separate mobile app):** a header with the logo, a **"+ Add"** button that is always visible, and the couple's avatars. Under it is a row of section tabs (Home · Budget · Venue · Vendors · Payments · Events · Settings) that scrolls sideways on a phone. The same layout works at every screen size. See [03-design.md](03-design.md).

### Key user flows

1. **First visit:** Landing → Sign up → Wizard (about 90 seconds) → Dashboard already filled in
2. **Paid the photographer an advance:** tap + → type 50000 → Photography → Advance paid → Save (about 5 seconds)
3. **Hotel quote arrives:** Venue → enter Rs. 6,500 per plate, 350 guests, ++ on → see the total → "Use this quote" updates the budget
4. **Reminder email:** "Balance due in 7 days" → tap "Mark as paid" in the email → opens the app on that payment → one tap → confetti

---

## 6. Default budget split (starting template)

These percentages are a **starting point for the wizard** only, based on the cost drivers we found (venue and food dominate). The couple can change everything. **Validate them with 3–5 real Sri Lankan couples or planners before launch.**

| Category | % of total | Notes |
|---|---:|---|
| Venue and catering (per plate) | 40% | The biggest line, driven by guest count |
| Drinks and liquor (+ corkage) | 6% | Optional, depends on the family |
| Photography and videography | 10% | Pre-shoot, album, drone |
| Décor and Poruwa / stage | 7% | Flowers, Poruwa, settee back |
| Bride's attire and dressing | 8% | Osariya / saree, bridal dresser, going-away outfit |
| Groom's attire | 3% | Kandyan costume or suit |
| Jewellery and rings | 6% | Thali for Tamil weddings |
| Music and entertainment | 4% | Band/DJ, drummers, dancers |
| Rituals and traditions | 2% | Nekath, Ashtaka, Jayamangala Gatha, kiribath |
| Cake, cake boxes and sweets | 2% | Cake structure, boxes for guests, kavili |
| Invitations and stationery | 2% | |
| Transport | 2% | Wedding car, guest transport |
| Gifts and thank-yous | 1% | |
| Honeymoon | 2% | |
| **Emergency buffer** | **5%** | Shown as a "safety cushion" |
| **Total** | **100%** | |

Templates for Tamil Hindu, Muslim and Christian weddings rename or swap categories (e.g. Muhurtham and Nalangu, Nikah and Walima, church fees and choir).

---

## 7. Email reminders spec

### Reminder types

| Reminder | When it's sent | Example subject line |
|---|---|---|
| **Payment coming up** | 7 days and 1 day before a due date (couple can change these) | "Rs. 150,000 to Shiran Photography is due next Tuesday" |
| **Payment due today** | 8:00 AM Sri Lanka time on the due date | "Today: balance for Cinnamon Grand" |
| **Overdue nudge** | 1 day and 3 days after, then weekly | "Did you pay Rose Décor? Tap to mark it paid" |
| **Weekly digest** | Sunday 9:00 AM | "Your week ahead: 2 payments, Rs. 210,000" |
| **Budget alert** | When a category goes over plan | "Décor is Rs. 80,000 over plan. Here's how to rebalance" |
| **Milestones** | 180 / 100 / 30 / 7 days before the wedding | "100 days to go! You've paid 58% of your budget" |
| **Invites** | When someone is invited | "Kasun invited you to plan your wedding budget" |
| **Checklist task due** (V1) | Same as payments | "Time to order the cake boxes" |

### Rules

- **Time zone:** Asia/Colombo for every send time
- **Quiet hours:** nothing between 9 PM and 7 AM
- **One email per day at most** for non-urgent reminders: several payments on the same day go into one email
- **Who gets it:** each member chooses in Settings (e.g. the partner gets payment reminders, parents only the weekly digest)
- **Per-payment control:** the couple can switch reminders off for a single payment
- **One-click actions in the email:** "Mark as paid" (a signed, expiring link that opens the app and confirms) and "Snooze 3 days"
- **Unsubscribe link** in every email (per type and all), as email providers and good manners require
- **Design:** the same playful branding, readable on a phone, with a plain-text version too
- **Reliability:** each reminder is recorded once sent, so nobody gets duplicates even if the job runs twice

The technical design (scheduler, email provider, templates) is in [04-tech/04-email-reminders.md](04-tech/04-email-reminders.md).

---

## 8. Design direction (for Step 2, to confirm)

- **Mood:** festive, warm, playful, like a Sri Lankan wedding morning, not a bank app
- **Colours (decided in Step 2): Kandyan Magul.** Ivory and antique gold like a Kandyan bride, Kandyan red for headings and buttons, betel-leaf green for "paid", warm amber for over-budget. See [03-design.md](03-design.md).
- **Shapes:** soft rounded cards (16–24 px radius), chunky progress bars, pill buttons
- **Motifs:** light line-art of lotus, Punkalasa, oil lamp, Poruwa and Liyawela patterns as small decorations, never cluttering the numbers
- **Mascot (optional):** a small friendly illustrated elephant that appears in empty states and celebrations
- **Type:** a rounded, friendly heading font with a clean, readable body font that has good number figures
- **Illustrations:** made with AI image tools from the prompts in [05-ai-image-prompts.md](05-ai-image-prompts.md)

---

## 9. Success measures

- A new couple reaches a filled-in dashboard in **under 2 minutes**
- Adding an expense takes **under 10 seconds** on a phone
- **Zero missed payments** for couples who keep reminders on
- The couple says it's **"fun"**, not "useful but boring"

---

## 10. Project roadmap (how we'll work, step by step)

| Step | What | Output | Status |
|---|---|---|---|
| **1** | Research and plan | `docs/01-market-research.md`, `docs/02-product-plan.md` | Done |
| **2** | Visual design (Claude Design canvas) | One responsive web app shown at desktop and phone width: landing, onboarding, dashboard, budget cards, add expense, venue calculator, vendor, payments, receipts & proof, reminder email. See `docs/03-design.md` | Done |
| **3** | Technical workflow docs | Next.js + MongoDB architecture, data models, API, auth, email reminder system, folder structure, coding conventions, build phases, deployment. See `docs/04-tech/` and `CLAUDE.md` | Done |
| **4** | AI image prompts | Prompts for ChatGPT / Midjourney etc. for hero art, mascot, empty states, social image. See `docs/05-ai-image-prompts.md`. Images generated and placed in the design (`design/images/`) | Done |
| **5** | Build | Following the Step 3 docs, phase by phase | **Phase 0 (foundations) done, waiting for your review** |

---

## 11. Questions for the couple before Step 2

1. Is the site **just for them**, or a product for other couples too?
2. ~~Which name do they like?~~ **Decided: MangalaMate**
3. Which **wedding style and events** are they planning (so the demo screens show their reality)?
4. ~~Colour direction?~~ **Decided: Kandyan Magul theme (ivory, antique gold, Kandyan red)**
5. **Mascot** elephant: yes or no?
6. Do parents need access, or is a PDF export enough?
