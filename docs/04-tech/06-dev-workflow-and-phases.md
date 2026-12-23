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
| Resend | Email. Verify the sending domain (SPF + DKIM + DMARC) | ✅ |
| Google Cloud console | OAuth client for "Continue with Google" | ✅ |
| Domain | e.g. `mangalamate.lk` or `.com` (`.lk` via the LK Domain Registry) | Paid |

> **Hobby plan note:** Vercel's Hobby plan is for personal, non-commercial projects. If this becomes a paid product, move to Pro.

---

## 2. Create the project

```bash
pnpm create next-app@latest mangalamate
#   Accept the recommended defaults: TypeScript, ESLint, Tailwind CSS, App Router,
#   no src/ directory, import alias @/*, AGENTS.md
cd mangalamate

# Core
pnpm add mongoose mongodb better-auth zod resend @react-email/components \
         cloudinary date-fns @date-fns/tz server-only browser-image-compression

# Dev
pnpm add -D vitest @vitest/coverage-v8 @testing-library/react jsdom \
            @playwright/test react-email prettier prettier-plugin-tailwindcss tsx

npx playwright install --with-deps chromium webkit
```

Then:
1. Copy `.env.example` → `.env.local` and fill it in (see [01-stack-and-architecture.md §4](01-stack-and-architecture.md#4-environment-variables)).
2. Copy the docs folder and `CLAUDE.md` from this planning repo into the new repo.
3. Put the Kandyan tokens in `app/globals.css` ([05-ui-build-guide.md §2](05-ui-build-guide.md)).
4. Add scripts to `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest",
    "test:e2e": "playwright test",
    "email:dev": "email dev --dir emails",
    "seed": "tsx scripts/seed.ts",
    "check": "pnpm lint && pnpm typecheck && pnpm test --run"
  }
}
```

5. `vercel link`, add env vars in the Vercel dashboard, add the Cloudinary keys, add `vercel.json` crons ([04-email-reminders.md §2](04-email-reminders.md)).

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
- **Commits:** Conventional Commits: `feat(payments): mark paid from timeline`, `fix(venue): round ++ total`.
- **PR template:** what changed, screenshots (phone + desktop), how to test, checklist from the UI definition of done.
- **Preview deployments:** every PR gets a Vercel preview URL. Previews use a separate Atlas database (`mangalamate_preview`) and `EMAIL_DRY_RUN=true`. **Never** point previews at production data.
- **Show the couple early:** share preview links with Nimali & Kasun's real counterparts after each phase and note their feedback in `docs/feedback.md`.

### Environments

| | Local | Preview | Production |
|---|---|---|---|
| Database | Local Docker MongoDB or Atlas `mangalamate_dev` | Atlas `mangalamate_preview` | Atlas `mangalamate` |
| Email | Dry run / `delivered@resend.dev` | Dry run | Real |
| Cloudinary | Dev environment | Dev environment | Production environment |
| Cron | Call manually with curl | Not run | Runs |

---

## 4. Testing strategy

| Layer | Tool | What | Must-have tests |
|---|---|---|---|
| Logic | Vitest | `lib/money`, `lib/venue`, `lib/budget-templates`, `lib/payers`, `lib/dates`, `lib/reminders/plan` | lakh parsing table; ++ example (Rs. 2,159,872 / 296 guests); template rounds to exact total; shared split; reminder offsets & dedupe |
| Permissions | Vitest + in-memory Mongo (`mongodb-memory-server`) | Every Server Action as owner / editor / viewer / stranger | Viewer can't write; stranger gets not-found |
| Components | Vitest + Testing Library | Keypad, ChipGroup, ProofPicker | Keypad 000 and delete; chip `aria-pressed` |
| End-to-end | Playwright, projects **"phone" (390×844, WebKit)** and **"desktop" (1280×800, Chromium)** | Real flows on the seeded demo wedding | Sign in (magic link via test inbox stub) → onboarding → add expense with photo → mark paid → see on Receipts; venue calculator; invite + accept as editor |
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

### Phase 0: Foundations (≈ 1 week)
- [ ] Project created, tokens, fonts, Liyawela/Lotus/Arch components
- [ ] `lib/db.ts`, models with indexes, seed script with demo wedding
- [ ] Better Auth: magic link + Google, sign-in page, `proxy.ts`
- [ ] AppHeader with tabs and "+ Add"; empty pages for every route
- [ ] CI running, Vercel production + previews, Atlas, Resend domain verified

### Phase 1: Budget core (≈ 2 weeks)
- [ ] `lib/money`, `lib/budget-templates` + tests
- [ ] Onboarding wizard (names, date, style, total budget, who's paying) → creates wedding, categories, events
- [ ] Home dashboard: days to go, budget ring, payer split, up next, category summary
- [ ] Budget page: category cards, filters, edit planned amounts
- [ ] Add expense modal: keypad, category, status, payer, due date

### Phase 2: Vendors, payments & proof (≈ 2 weeks)
- [ ] Vendors list + vendor page with payment schedule builder and stepper
- [ ] Payments timeline + calendar, Mark paid (optimistic), snooze
- [ ] Cloudinary signed uploads (authenticated assets), ProofPicker in Add expense and vendor instalments
- [ ] Receipts page: gallery, filters, viewer, missing-proof list, download
- [ ] Activity feed rows for paid / uploaded

### Phase 3: Venue & events (≈ 1 week)
- [ ] `lib/venue` + tests; Venue calculator with ++ toggle, guest slider, "guests that fit"
- [ ] Compare quotes; choose a quote → update the venue plan
- [ ] Events page (engagement, Poruwa, homecoming…), tag payments to events

### Phase 4: Reminders & sharing (≈ 2 weeks)
- [ ] `emailLog`, planner + tests, sender with idempotency, cron routes
- [ ] React Email templates (daily, digest, alert, milestone, invite, magic link)
- [ ] Signed action links + confirm page; one-click unsubscribe
- [ ] Invites (owner), roles, member list, per-person reminder settings

### Phase 5: Landing, polish & launch (≈ 1–2 weeks)
- [ ] Landing page with hero art and guest-slider demo (Step 4 images)
- [ ] Empty / loading / error states with Mate; celebrations
- [ ] Settings: wedding details, payers, ++ defaults, delete wedding, export CSV
- [ ] Privacy policy & terms (receipts are financial data: say who can see them and how long they're kept)
- [ ] Accessibility pass, Lighthouse mobile ≥ 90, real-phone testing (Android Chrome + iPhone Safari)
- [ ] **Launch checklist** (§7)

### V1 (after launch)
Gifts tracker · checklist · PDF summary for parents · receipts ZIP export · bounce webhook · Sinhala & Tamil · PWA install · reading amounts from receipt photos.

---

## 7. Launch checklist

- [ ] Production env vars set; secrets are long random strings; `.env*` not in git
- [ ] Atlas: production user with least privilege, IP access list, backups on
- [ ] Receipts are Cloudinary **authenticated** assets; the plain (unsigned) URL returns an error; `/api/files/<id>` while signed out → denied; no unsigned upload presets exist
- [ ] Resend domain verified; test email lands in Gmail inbox (not spam) with SPF/DKIM/DMARC passing
- [ ] Cron jobs visible in Vercel → Settings → Cron Jobs; first run's logs checked
- [ ] Google OAuth consent screen published with the production domain
- [ ] Error monitoring on (Vercel logs, or Sentry)
- [ ] Seed script refuses production; demo data not in production
- [ ] The couple has created their real wedding and invited their parents

---

## 8. Working with Claude Code on this project

- `CLAUDE.md` at the repo root points to these docs and lists the hard rules (money in cents, `requireMember` everywhere, mobile first, Kandyan tokens, "wedding" not "Mangala").
- Ask for **one phase item at a time**, with tests, then review the preview at 390 px and 1280 px.
- Before using a library API, have Claude check current docs (Next.js 16, Better Auth, Resend, Cloudinary change often).
- Keep `docs/` up to date in the same PR when a decision changes.
