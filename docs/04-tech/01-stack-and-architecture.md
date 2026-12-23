# 04.1 · Stack & Architecture

> Step 3 of the project. What we build MangalaMate with, how the pieces fit, and where every file goes.
> Library facts were checked against current docs on 23 Dec 2026 (Next.js 16, Better Auth, Nodemailer, Vercel). **Re-check versions when you start building.**

---

## 1. The stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router, TypeScript, React Server Components, Server Actions) | One codebase for the landing page, the app and the API. Fast on phones because most pages render on the server. |
| Styling | **Tailwind CSS v4** (`@theme` tokens in CSS) | Comes with `create-next-app`. The Kandyan design tokens map straight into it (see [05-ui-build-guide.md](05-ui-build-guide.md)). |
| Database | **MongoDB Atlas** + **Mongoose** | Flexible documents suit weddings, which all differ (events, categories, schedules). Free M0 cluster to start. |
| Auth | **Better Auth** (MongoDB adapter, email + password with first/last name, password reset by email) | Modern, TypeScript-first, works with MongoDB and Next.js. **Alternative:** Auth.js v5 (`next-auth`) with `@auth/mongodb-adapter`, if you prefer it. |
| Email | **Nodemailer + Gmail SMTP** + **React Email** | Personal app: sends from the couple's own Gmail with an App Password, no email service account or domain. ~500 recipients/day is far more than needed. `emailLog` stops duplicates. React templates match the design |
| Scheduling | **Vercel Cron** (start) → **Vercel Schedules** or Pro cron when needed | Runs the daily reminder job. The job is written so any scheduler can call it. |
| Validation | **Zod** | One schema validates forms on the client and the server |
| File storage (receipts & proof) | **Cloudinary** (`cloudinary` Node SDK): signed direct uploads from the browser as **`type: "authenticated"`** (private) assets; our own route checks membership, then hands out a signed URL. Cloudinary also makes the thumbnails and compressed versions. | Receipts and bank screenshots are private financial documents: never public URLs |
| Image handling | Compress and resize images in the browser before upload (max ~1600 px, WebP/JPEG). Accept `image/*` and `application/pdf`, 10 MB limit. | Phone photos are large; Sri Lankan mobile data costs money |
| Charts | Hand-made SVG (budget ring, bars) | Only a few simple shapes are needed, so no heavy chart library |
| PDF export | `@react-pdf/renderer` (V1) | PDF summary for parents |
| Tests | **Vitest** (logic) + **Playwright** (key flows on phone and desktop sizes) | |
| Hosting | **Vercel** (functions in Mumbai `bom1`) + **Atlas in Mumbai** (`ap-south-1`) | The closest region to Sri Lanka, so the app feels fast |
| Package manager | **pnpm** | Fast installs, strict dependencies |

### Rules for the stack

- **Server first.** Pages are Server Components that read from MongoDB directly. Only interactive parts (forms, slider, toggles) are Client Components.
- **Mutations are Server Actions.** Route Handlers (`app/api/...`) only exist for things outside the app: auth, cron, email links, exports, webhooks.
- **Money is stored as whole cents in integers** (`amountCents: 125000000` = Rs. 1,250,000.00). No floating-point money anywhere.
- **Dates are stored in UTC.** Every "today" calculation uses the wedding's time zone (`Asia/Colombo`).
- **Every query is scoped to a wedding the user belongs to.** No exceptions (see [03-api-auth-and-logic.md](03-api-auth-and-logic.md)).

---

## 2. Architecture

```mermaid
flowchart LR
  subgraph Browser["Couple's phone / laptop"]
    UI["Next.js pages<br/>(Server + Client Components)"]
  end

  subgraph Vercel["Vercel (bom1)"]
    RSC["Server Components<br/>read data"]
    SA["Server Actions<br/>add expense, mark paid…"]
    API["Route Handlers<br/>/api/auth · /api/cron · /api/email · /api/export"]
    PROXY["proxy.ts<br/>protects /app routes"]
  end

  subgraph Data["MongoDB Atlas (Mumbai)"]
    DB[("weddings · categories · vendors<br/>payments · quotes · members<br/>emailLog · auth collections")]
  end

  CRON["Vercel Cron<br/>daily 02:00 UTC ≈ 7:30–8:30 AM Sri Lanka"]
  SMTP["Gmail SMTP<br/>(Nodemailer)"]
  CLD["Cloudinary<br/>private receipts & proof"]
  INBOX["Couple's inbox"]

  UI --> PROXY --> RSC --> DB
  UI --> SA --> DB
  UI -- "signed upload" --> CLD
  API -- "signed URL after membership check" --> CLD
  CRON --> API
  API --> DB
  API --> SMTP --> INBOX
  INBOX -- "Mark as paid link" --> API
```

### Request flow examples

1. **Open dashboard:** `proxy.ts` checks the session cookie → `app/(app)/w/[weddingId]/page.tsx` (Server Component) calls `getDashboard(weddingId)` → MongoDB aggregation → HTML streamed to the phone.
2. **Add expense:** the Add expense form (Client Component) calls the `addPayment` Server Action → Zod validation → membership check → insert → `revalidatePath` → the dashboard updates.
3. **Morning reminders:** Vercel Cron calls `GET /api/cron/reminders` with `Authorization: Bearer CRON_SECRET` → finds due payments → writes `emailLog` rows → sends through Gmail SMTP (each email once, guarded by the unique `emailLog` key).
4. **"Mark as paid" from email:** the link opens `/email/action?token=…` → a page asks "Mark Rs. 150,000 to Shiran Photography as paid?" → the user taps **Confirm** (a POST) → the payment is updated. **Links in emails never change data on GET**, because email scanners open links automatically.

---

## 3. Folder structure

```
mangalamate/
├── app/
│   ├── (marketing)/                  # Public pages
│   │   ├── page.tsx                  # Landing page
│   │   ├── privacy/page.tsx
│   │   └── terms/page.tsx
│   ├── (auth)/
│   │   ├── register/ sign-in/        # Email + password
│   │   ├── forgot-password/ reset-password/
│   │   └── invite/[token]/page.tsx   # Accept partner/family invite
│   ├── (app)/                        # Signed-in area (AppHeader layout)
│   │   ├── layout.tsx                # Loads session, renders AppHeader
│   │   ├── onboarding/page.tsx       # 5-step wizard
│   │   └── w/[weddingId]/
│   │       ├── page.tsx              # Home dashboard
│   │       ├── budget/page.tsx
│   │       ├── budget/[categoryId]/page.tsx
│   │       ├── venue/page.tsx        # Per-plate calculator
│   │       ├── vendors/page.tsx
│   │       ├── vendors/[vendorId]/page.tsx
│   │       ├── payments/page.tsx
│       ├── receipts/page.tsx     # Receipts & proof gallery
│   │       ├── events/page.tsx
│   │       ├── gifts/page.tsx        # V1
│   │       ├── checklist/page.tsx    # V1
│   │       ├── settings/page.tsx     # Details, members, reminders, export, delete
│   │       └── @modal/(.)add/page.tsx  # "Add expense" as a modal (intercepting route)
│   ├── email/action/page.tsx         # Confirm page for email buttons
│   ├── api/
│   │   ├── auth/[...all]/route.ts    # Better Auth handler
│   │   ├── cron/reminders/route.ts   # Daily reminder job
│   │   ├── email/unsubscribe/route.ts  # One-click unsubscribe (POST)
│   ├── files/sign/route.ts       # Signs a Cloudinary upload after a membership check
│   ├── files/[fileId]/route.ts   # Membership check → redirect to a signed Cloudinary URL
│   │   └── export/[weddingId]/route.ts # CSV / PDF (V1)
│   ├── layout.tsx                    # Fonts, <html lang>, metadata
│   └── globals.css                   # Tailwind + Kandyan @theme tokens
├── components/
│   ├── ui/                           # Button, Card, Chip, StatTile, ProgressBar, Segmented, Switch, Input
│   ├── kandyan/                      # LiyawelaBand, LotusDivider, ArchFrame
│   ├── money/                        # AmountField, BudgetRing
│   ├── app/                          # AppHeader, PaymentRow, CategoryCard, VendorStepper, EventCard
│   └── marketing/                    # Hero, FeatureCard, GuestSliderDemo
├── lib/
│   ├── auth.ts                       # Better Auth server config
│   ├── auth-client.ts                # Better Auth React client
│   ├── db.ts                         # Cached Mongoose + MongoClient connection
│   ├── cloudinary.ts                 # Configured Cloudinary SDK (server-only), sign/url helpers
│   ├── models/                       # Mongoose models (see 02-data-model.md)
│   ├── data/                         # Read functions used by Server Components
│   ├── actions/                      # Server Actions (mutations)
│   ├── permissions.ts                # requireMember(), role checks
│   ├── money.ts                      # parseAmount("12.5L"), formatLKR(), lakhs
│   ├── budget-templates.ts           # Default splits per wedding style
│   ├── dates.ts                      # Asia/Colombo helpers
│   ├── reminders/                    # Planner, sender, tokens (see 04-email-reminders.md)
│   └── validation/                   # Zod schemas
├── emails/                           # React Email templates
├── public/images/                    # AI-generated art from Step 4 (webp)
├── tests/
│   ├── unit/                         # Vitest
│   └── e2e/                          # Playwright (phone 390×844 + desktop 1280×800)
├── proxy.ts                          # Next.js 16 proxy (was middleware.ts): auth gate for /onboarding, /w/*
├── vercel.json                       # Cron schedule
├── .env.example
├── CLAUDE.md                         # Instructions for Claude Code when building
└── package.json
```

---

## 4. Environment variables

Put these in `.env.local` (never commit it) and in Vercel → Project → Settings → Environment Variables. Commit only `.env.example` with empty values.

| Variable | What it is |
|---|---|
| `MONGODB_URI` | Atlas connection string (database name `mangalamate`) |
| `BETTER_AUTH_SECRET` | Long random string (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, the real domain in production |
| `GMAIL_USER` | The Gmail address that sends emails (e.g. the couple's own, or a new `mangalamate.yourname@gmail.com`) |
| `GMAIL_APP_PASSWORD` | 16-character Google **App Password** for that account (needs 2-Step Verification). Not the normal password. Server-only. |
| `EMAIL_FROM_NAME` | Display name, `MangalaMate`. Gmail always uses `GMAIL_USER` as the address. |
| `EMAIL_DRY_RUN` | `true` → print emails in the server log instead of sending (also automatic when the Gmail variables are empty) |
| `CRON_SECRET` | Random string. Vercel sends it as `Authorization: Bearer …` to cron routes. |
| `EMAIL_ACTION_SECRET` | Random string used to sign "Mark as paid" / "Snooze" / unsubscribe links |
| `NEXT_PUBLIC_APP_URL` | Public base URL for links in emails |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary product environment credentials (Console → Settings → API Keys). The secret is server-only. |

---

## 5. Key decisions log

| # | Decision | Reason | Revisit when |
|---|---|---|---|
| D1 | One responsive web app, no native app | The couple asked for this; one codebase; works on every phone | Users ask for push notifications → add a PWA first |
| D2 | MongoDB + Mongoose | Requested stack; flexible wedding structures | Heavy reporting needs → add aggregation views |
| D3 | Money in integer cents | No rounding bugs | Never |
| D4 | Better Auth over Auth.js | Current, TypeScript-first, MongoDB adapter, email + password | If the team already knows Auth.js, switching is fine |
| D5 | Daily cron, idempotent job | Works on the free Vercel plan; safe to re-run | More precise send times needed → hourly via Vercel Schedules or Pro |
| D6 | Email links confirm on a page (POST), never on GET | Email security scanners pre-open links | Never |
| D7 | Multi-couple accounts from day one | Costs little; supports parents, partner and future couples | — |
| D9 | Cache Components off; MongoDB driver pinned to v7; app in the same repo as the docs | Per-user live pages; Better Auth adapter supports driver 6/7 only; one place for everything | Landing page needs caching → enable per route; Better Auth supports driver 8 |
| D10 | Email through Gmail SMTP (Nodemailer) instead of Resend | Personal use by one couple: no extra account, no domain or DNS setup | Many users, or Google starts blocking the server's sign-ins → move to an email service (Resend, SES, Brevo) |
| D11 | Email + password accounts (first name, last name) instead of email sign-in links | The couple asked for register and login pages; works without waiting for an email; matches the original product plan | Couples forget passwords often → add sign-in links back as "Email me a link instead" |
| D12 | No "Continue with Google" | Personal app: email + password is enough, and it saves setting up a Google Cloud OAuth client | Many users ask for it → add Better Auth's Google provider back (a few lines in `lib/auth.ts` plus a button) |
| D14 | Upload signing as Server Actions (`startUpload`, `finishUpload`), not `/api/files/sign` and `/complete` routes | Same checks, less code: actions get the session and typed inputs for free. Only the image redirect needs a real URL, so only `/api/files/[fileId]` is a route | A native app or third party needs to upload → add routes |
| D13 | No on-screen number keypad in Add expense | The phone's own number keyboard (`inputMode="decimal"`) does the job, the form is shorter, and typing "50k" / "3.5L" works everywhere | Couples find typing amounts slow → bring back a keypad component |
| D15 | No venue calculator or venue quotes (removed in Phase 3) | The app's core is tracking wedding expenses. A per-plate "++" calculator and quote comparison is extra planning that the couple doesn't need; the hotel bill is added like any other expense under Venue & food | Couples keep asking how much a "++" quote really costs → add a small "++" helper on the Venue & food page, not a whole screen |
| D16 | One reminder email per person per day; the Sunday "week ahead" rides in it. One cron job, no separate digest or cleanup jobs | Simpler, and it keeps the "at most one email a day" rule without juggling two jobs. Files are deleted from Cloudinary straight away and payments can't be deleted yet, so a nightly cleanup had nothing to do | Couples want the digest at another time, or soft-deleted data appears → add the second job back |
| D17 | Email "Mark as paid" / "Snooze" links work without signing in: the signed, 7-day, one-action token is the permission. If a different person is signed in, nothing happens | Tapping a reminder on a phone shouldn't need a password. The token only ever names one payment and one action, and the page still asks for a tap (POST) | Links get forwarded or abused → require sign-in before Confirm |
| D18 | Landing "how it works" is a CSS/SVG phone scene (4 steps), not Three.js | No 3D library to download on phones; it plays only while on screen, pauses on hover/focus or with a button, and doesn't auto-play with reduced motion | A real 3D moment is wanted and the page stays fast on mid-range Android |
| D19 | Settings: the owner edits names, guests, reminder days and payers; exports a CSV; deletes the wedding after typing "delete". Payers with payments can't be removed (rename instead). Deleting removes receipt files from Cloudinary first; if that fails, nothing is deleted | Keeps the couple in control of their data without a support desk; no orphaned receipts | Accidental deletes happen → add a 30-day soft delete |
| D20 | Landing page is a guided tour of one working demo wedding (Nimali & Kasun), redone 24 Dec 2026: hero phone, then 8 steps in the order couples use the app (set up, vendors, expenses, reminders, receipts, home, events & families, together). Desktop: the story scrolls while one sticky phone follows the step in view; phones: each step has its own phone. All phones share one state (`lib/demo-wedding.ts`, pure and unit tested; nothing saved or sent), so an expense added in step 3 moves the ring in step 6. "Start with this budget" sets a 1-hour first-party cookie `mm-try` that onboarding reads to pre-fill style and budget; `createWedding` deletes it. Replaces the D18 how-it-works phone | Visitors see and use the whole user flow, not one feature, with the same parser, templates and money rules as the app. The cookie lets the server pass starting values to the wizard with no flash of empty fields |
| D21 | Lining figures everywhere: `html { font-feature-settings: "lnum" 1 }` | Cormorant Garamond defaults to old-style figures (a "1" looks like a small "I"), which made amounts hard to read wherever the serif was used outside headings. `font-feature-settings` can't be undone by Tailwind's `tabular-nums` |
| D8 | Proof files in Cloudinary (authenticated assets), metadata in MongoDB | Receipts are private; Cloudinary gives uploads, thumbnails and compression in one service; MongoDB is not a file store | Storage or bandwidth costs grow → compare Cloudinary paid plans with Cloudflare R2 / S3 |
