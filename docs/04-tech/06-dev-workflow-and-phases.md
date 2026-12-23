# 04.6 · Dev Workflow, Build Phases & Launch

> Step by step from an empty folder to a live app the couple can use, plus the daily routine for building it.

---

## 1. Accounts & tools to set up first

| What | Why | Free tier OK? |
|---|---|---|
| Node.js 22 LTS + pnpm (`corepack enable`) | Run the app | — |
| Git + GitHub repo (private) | Code, PRs, CI | ✅ |
| MongoDB Atlas | Database. Create an M0 cluster in **Mumbai (ap-south-1)**, a DB user, and allow Vercel's IPs (or 0.0.0.0/0 with a strong password at first) | ✅ |
| Vercel | Hosting and cron. Set the function region to **bom1 (Mumbai)** | ✅ Hobby to start |
| Cloudinary | Receipt & proof storage, thumbnails. Create **two product environments** (dev and production); turn on "Allow delivery of PDF and ZIP files" in Security settings | ✅ Free plan to start |
| Gmail account | Sends the emails. Turn on 2-Step Verification, then create an **App Password** (Google Account → Security → App passwords). A separate Gmail just for the app keeps the couple's inbox tidy | ✅ |
| Domain | e.g. `mangalamate.lk` or `.com` (`.lk` via the LK Domain Registry) | Paid |

> **Hobby plan note:** Vercel's Hobby plan is for personal, non-commercial projects. If this becomes a paid product, move to Pro.

---

## 2. Create the project (done in Phase 0)

The app lives **in this same repository**, next to `docs/` and `design/`. It was created on 23 Dec 2026 with:

```bash
pnpm create next-app@latest mangalamate --yes --ts --tailwind --eslint --app --no-src-dir \
  --import-alias "@/*" --use-pnpm --no-cache-components --disable-git --skip-install
# then the files were copied into the repo root and installed:
pnpm add mongoose mongodb@^7.9 better-auth zod nodemailer server-only date-fns @date-fns/tz
pnpm add -D @types/nodemailer
pnpm add -D vitest @vitest/coverage-v8 tsx @playwright/test prettier prettier-plugin-tailwindcss
```

Notes from setting it up:
- **Next.js 16.5** with Turbopack, Tailwind v4 (`@tailwindcss/turbopack`), React 19.3. `AGENTS.md` (written by Next.js) points coding agents to the docs bundled in `node_modules/next/dist/docs/`; read those before using a Next.js API.
- **Cache Components is off** (`--no-cache-components`): almost every page is per-user and live, so caching gives little and makes `headers()`/session reads harder. Revisit for the landing page later.
- **MongoDB driver must stay on v7** (`mongodb@^7.9`). Better Auth's MongoDB adapter supports driver 6 or 7; driver 8 sends an option (`timeoutMS`) inside index definitions that the server rejects. Mongoose 9 also uses driver 7, so there is one driver in the project.
- **Playwright browsers:** once per machine, `pnpm exec playwright install webkit chromium`. Then `pnpm test:e2e` (needs local MongoDB running; it builds the app and uses port 3100, so your `pnpm dev` on 3000 can keep running).
- Phase 1–4 packages (`cloudinary`, `@react-email/components`, `react-email`, `browser-image-compression`, Testing Library) are added in the phase that needs them.

### Run it locally

1. **Database:** any MongoDB 7+ on `localhost:27017`. This PC already has the **MongoDB Community server running as a Windows service**. Alternatively `pnpm db:up` starts one in Docker (`docker-compose.yml`), if Docker Desktop works.
2. `.env.local` (git-ignored) holds local values; copy `.env.example` on a new machine. With `EMAIL_DRY_RUN=true`, emails (including password-reset links) are printed in the dev server log instead of sent.
3. `pnpm dev` → http://localhost:3000
4. Create an account at `/register`, then `pnpm seed --email <that email>` to load the demo wedding (Nimali & Kasun) as its owner, and open `/home`.

### Scripts

| Script | Does |
|---|---|
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm check` | lint + type check (with route type generation) + unit tests |
| `pnpm test` | Vitest in watch mode; `pnpm test:coverage` for coverage |
| `pnpm seed [--email you@x]` | Demo wedding; refuses non-localhost databases unless `ALLOW_SEED=true` |
| `pnpm db:up` / `db:down` | Optional Docker MongoDB |

Before deploying: `vercel link`, add env vars in the Vercel dashboard, add the Cloudinary keys, add `vercel.json` crons ([04-email-reminders.md §2](04-email-reminders.md)).

---

## 3. Daily workflow

```mermaid
flowchart LR
  A[Pick a task from the phase checklist] --> B[Branch: feat/payments-mark-paid]
  B --> C[Build: logic + unit test first, then UI]
  C --> D[pnpm check + check at 390px and 1280px]
  D --> E[PR with screenshots]
  E --> F[CI green + Vercel preview]
  F --> G[Squash-merge to main → production deploy]
```

- **Branches:** `main` is always deployable. Work on `feat/…`, `fix/…`, `docs/…`. Small PRs (under ~400 lines).
- **Commits:** Conventional Commits: `feat(payments): mark paid from timeline`, `fix(events): keep payments when an event is removed`.
- **PR template:** what changed, screenshots (phone + desktop), how to test, checklist from the UI definition of done.
- **Preview deployments:** every PR gets a Vercel preview URL. Previews use a separate Atlas database (`mangalamate_preview`) and `EMAIL_DRY_RUN=true`. **Never** point previews at production data.
- **Show the couple early:** share preview links with Nimali & Kasun's real counterparts after each phase and note their feedback in `docs/feedback.md`.

### Environments

| | Local | Preview | Production |
|---|---|---|---|
| Database | Local Docker MongoDB or Atlas `mangalamate_dev` | Atlas `mangalamate_preview` | Atlas `mangalamate` |
| Email | Dry run (printed in the log) | Dry run | Real, through Gmail |
| Cloudinary | Dev environment | Dev environment | Production environment |
| Cron | Call manually with curl | Not run | Runs |

---

## 4. Testing strategy

| Layer | Tool | What | Must-have tests |
|---|---|---|---|
| Logic | Vitest | `lib/money`, `lib/budget-templates`, `lib/payers`, `lib/dates`, `lib/reminders/plan` | lakh parsing table; template rounds to exact total; shared split; reminder offsets & dedupe |
| Permissions | Vitest + in-memory Mongo (`mongodb-memory-server`) | Every Server Action as owner / editor / viewer / stranger | Viewer can't write; stranger gets not-found |
| Components | Vitest + Testing Library | AmountField, Chip, ProofPicker | Lakh read-out; chip `aria-pressed` |
| End-to-end | Playwright, projects **"phone" (390×844, WebKit)** and **"desktop" (1280×800, Chromium)**. `pnpm test:e2e` builds the app and runs it on port 3100 against a throwaway local `mangalamate_e2e` database (wiped at the start of each run) | Real flows from a fresh account | Register → onboarding → add expense → due later → mark paid → full-page Add (done). Later: proof photo → Receipts; venue calculator; invite + accept as editor. One sign-up per device per run (sign-up is rate limited) |
| Accessibility | `@axe-core/playwright` | Each main page | No serious violations |

Coverage goal: **100% for `lib/`** (money and reminders must not be wrong), no number goal for UI.

---

## 5. CI (GitHub Actions)

`.github/workflows/ci.yml` on every PR:
1. `pnpm install --frozen-lockfile`
2. `pnpm lint` · `pnpm typecheck` · `pnpm test --run --coverage`
3. `pnpm build`
4. Playwright against the build, with a MongoDB service container and `pnpm seed`
5. Upload the Playwright report on failure

Vercel builds and deploys separately. Turn on "Require CI to pass" for `main` in GitHub branch protection.

---

## 6. Build phases

Each phase ends with a demo to the couple. Tick items off in PRs.

### Phase 0: Foundations (code done 23 Dec 2026)
- [x] Project created, tokens, fonts, Liyawela/Lotus/Arch components
- [x] `lib/db.ts`, models with indexes, seed script with demo wedding
- [x] Better Auth: register / sign in with email + password, forgot and reset password, `proxy.ts`
- [x] AppHeader with tabs and "+ Add"; placeholder pages for every route; 404 and error pages
- [x] CI workflow written (`.github/workflows/ci.yml`): lint, type check, unit tests, build
- [ ] **Your accounts (needs you):** GitHub repo + push (then CI runs), Vercel project, MongoDB Atlas cluster, Gmail App Password, Cloudinary
- [x] Playwright end-to-end tests: set up in Phase 1 with the first real flows

### Phase 1: Budget core (≈ 2 weeks)
- [x] `lib/money` + `lib/budget` + tests (`lib/budget-templates` already done in Phase 0)
- [x] Onboarding wizard (names, date, style, events, total budget, who's paying) → creates wedding, categories, events
- [x] Home dashboard: days to go, budget ring, over-plan nudge, up next with Mark paid, who's paying, milestones, events
- [x] Budget page: category cards, family filters, change total; category page with expenses and "edit plan" from the safety cushion; add a category
- [x] Add expense pop-up (`@modal/(.)add` intercepting route, full page on refresh): amount box, category, status, payer / shared, due date, note
- [x] Playwright: register → onboarding → add expense → due later → Mark paid → full-page Add, on phone (WebKit) and desktop (Chromium)

Notes from Phase 1:
- No on-screen keypad (D13): one big amount box with the phone's number keyboard.
- The "Buffer" category is now called **Safety cushion** everywhere, as in the design.
- Event filters on the Budget page wait for Phase 3 (events tagging).

### Phase 2: Vendors, payments & proof (≈ 2 weeks)
- [x] Vendors list + vendor page with payment schedule builder and stepper
- [x] Payments timeline + calendar, Mark paid (optimistic), snooze
- [x] Cloudinary signed uploads (authenticated assets), ProofPicker in Add expense and vendor instalments
- [x] Receipts page: gallery, filters, viewer, missing-proof list, download
- [x] Activity feed rows for paid / uploaded
- [x] Playwright: vendor with advance + balance → Payments timeline → snooze → calendar → Receipts missing-proof list → home activity feed

Notes from Phase 2:
- Uploads go through Server Actions, not `/api/files/sign` and `/complete` routes (D14). Only the image redirect `/api/files/[fileId]` is a route.
- Instalment proof: the vendor page's "Add proof" opens `/receipts?add=<paymentId>`, which uploads straight onto that payment.
- "Remind me later" (1 day, 3 days, a week) sets `snoozedUntil`; it shows on payments due within 7 days or late. The due date doesn't change.
- Real uploads aren't in the Playwright test (CI has no Cloudinary keys); they were checked by hand: signed upload, thumbnail, download, and the unsigned URL returns 401.
- The new one-line logo (`design/brand/logo-horizontal-original.webp`) is in the header, the welcome page and the sign-in pages; the tab and home-screen icons use its first letter "ම".
- Motion layer added (05-ui-build-guide.md §5): page changes, card cascades, logo sheen, Mate float, ring and bars, pop-up, petals on success. Off with reduced motion.

### Phase 3: Events (≈ 1 week)
- [x] ~~Venue calculator and quote comparison~~: built, then removed (D15). The app's core is expense tracking
- [x] Events page (engagement, Poruwa, homecoming…): cards with date, time, venue, guests, days to go and tagged totals; add / edit / remove events
- [x] Tag payments to events: "For which event?" chips in Add expense (`?event=` preselects), tag and untag from the event page

Notes from the build:
- The wedding-day event can't be removed; changing its date also moves the wedding date (and the countdown).
- Removing any other event keeps its payments, just without the tag.
- Home event cards now open the event page.

### Phase 4: Reminders & sharing (≈ 2 weeks)
- [x] `emailLog`, planner + tests, sender with idempotency, cron route (`/api/cron/reminders`, 02:00 UTC)
- [x] React Email templates: one daily email (payments, over-plan, receipts, milestones, Sunday week ahead), invite, password reset
- [x] Signed action links + confirm page; one-click unsubscribe
- [x] Invites (owner), roles, member list, per-person reminder settings (Settings page)

Notes from the build:
- One email per person per wedding per day; the Sunday digest is part of it, and there's no cleanup job (D16).
- Email action links work without signing in, but never for a different signed-in person (D17).
- React Email is now one package, `react-email` (render + components); `pnpm email:dev` previews templates on port 3001.
- In dry run, `EMAIL_OUTBOX_DIR` also writes emails to a file; only the Playwright server sets it, so tests can open invite and reminder links.
- Playwright covers: reminder email → "Mark as paid" → confirm; a second run the same day sends nothing; the cron route refuses a missing secret; invite → sign up → join as a viewer (no "Add" button).

### Phase 5: Landing, polish & launch (≈ 1–2 weeks)
- [x] Full SaaS-style landing page (Kandyan look, not a template): sticky header with Sign in / Start free; hero with the logo, one-line promise and hero art; feature sections (budget ring, vendor payment plans, receipts & proof, email reminders, both families' share); "Made for Sri Lankan weddings" (lakhs, Poruwa, homecoming, both families); free and private; FAQ; final call to action with Mate; footer with privacy and terms. No made-up reviews or numbers
- [x] Animated "how it works" on the landing page (add an expense → see the ring fill → get a reminder → snap a receipt). Three.js or a lighter option, chosen then; it must stay fast on phones and respect reduced motion
- [x] Empty / loading / error states with Mate; celebrations
- [x] Settings: wedding details, payers, delete wedding, export CSV
- [x] Privacy policy & terms (receipts are financial data: say who can see them and how long they're kept)
- [x] Accessibility pass (axe in Playwright, WCAG 2.1 AA) · [x] Lighthouse mobile ≥ 90 · [ ] real-phone testing (Android Chrome + iPhone Safari)
- [ ] **Launch checklist** (§7)

Notes from the build:
- "How it works" is CSS/SVG in a phone frame, not Three.js (D18; now the D20 tour). Scroll reveals use CSS scroll-driven animations and are skipped with reduced motion or in browsers without them.
- Landing copy matches what's built: no "++", guest slider or parents' PDF.
- Landing redesigned after Phase 5 (D20): an 8-step tour of one working demo wedding (setup to inviting family), sticky phone on desktop, a phone per step on mobile; the setup step pre-fills onboarding. Lining figures app-wide (D21). Playwright walks every step on phone and desktop.
- Settings (owner): wedding details, payers, CSV export, delete wedding (D19). Home shows a first-expense card for a new wedding; Payments has a Mate empty state.
- Next 16 deprecates `Image priority`: use `loading="eager"` (+ `fetchPriority="high"` for the header logo, the phone LCP).
- Axe found a name/label mismatch on the header avatar link (fixed); small chips, header tabs and Snooze are now 44 px tall.
- One Lighthouse mobile run on the production build (23 Dec 2026): landing 90 / 100 / 100 / 100 (performance, accessibility, best practices, SEO); privacy 95; sign-in 91. Not part of CI.
- Playwright: landing, privacy, terms, sign-in and forgot-password scanned with axe; the main journey adds settings, export and delete, and scans Home, Payments and Settings.

### V1 (after launch)
Gifts tracker · checklist · PDF summary for parents · receipts ZIP export · bounce webhook · Sinhala & Tamil · PWA install · reading amounts from receipt photos.

---

## 7. Launch checklist

- [ ] Production env vars set; secrets are long random strings; `.env*` not in git
- [ ] Atlas: production user with least privilege, IP access list, backups on
- [ ] Receipts are Cloudinary **authenticated** assets; the plain (unsigned) URL returns an error; `/api/files/<id>` while signed out → denied; no unsigned upload presets exist
- [ ] Gmail App Password set in Vercel; a test email from production reaches the couple's inbox (not spam)
- [ ] Cron jobs visible in Vercel → Settings → Cron Jobs; first run's logs checked
- [ ] Error monitoring on (Vercel logs, or Sentry)
- [ ] Seed script refuses production; demo data not in production
- [ ] The couple has created their real wedding and invited their parents

---

## 8. Working with Claude Code on this project

- `CLAUDE.md` at the repo root points to these docs and lists the hard rules (money in cents, `requireMember` everywhere, mobile first, Kandyan tokens, "wedding" not "Mangala").
- Ask for **one phase item at a time**, with tests, then review the preview at 390 px and 1280 px.
- Before using a library API, have Claude check current docs (Next.js 16, Better Auth, Nodemailer, Cloudinary change often).
- Keep `docs/` up to date in the same PR when a decision changes.
