# CLAUDE.md: MangalaMate

MangalaMate is a playful, mobile-first **responsive web app** (not a native app) that helps Sri Lankan couples plan their wedding budget, with email reminders and receipt/bank-transfer proof uploads. Look and feel: **Kandyan Magul** (ivory, antique gold, Kandyan red).

## Read first

| Need | Doc |
|---|---|
| What we're building and why | [docs/02-product-plan.md](docs/02-product-plan.md) |
| How it looks | [docs/03-design.md](docs/03-design.md) · source boards in [design/canvas/](design/canvas/) |
| Stack, architecture, folders, env vars | [docs/04-tech/01-stack-and-architecture.md](docs/04-tech/01-stack-and-architecture.md) |
| Collections, fields, indexes | [docs/04-tech/02-data-model.md](docs/04-tech/02-data-model.md) |
| Auth, roles, Server Actions, money logic, uploads | [docs/04-tech/03-api-auth-and-logic.md](docs/04-tech/03-api-auth-and-logic.md) |
| Email reminders | [docs/04-tech/04-email-reminders.md](docs/04-tech/04-email-reminders.md) |
| Building UI from the design | [docs/04-tech/05-ui-build-guide.md](docs/04-tech/05-ui-build-guide.md) |
| Setup, testing, CI, phases, launch | [docs/04-tech/06-dev-workflow-and-phases.md](docs/04-tech/06-dev-workflow-and-phases.md) |

## Stack

Next.js 16 (App Router, Server Components, Server Actions, `proxy.ts`) · TypeScript · Tailwind v4 · MongoDB Atlas + Mongoose · Better Auth (email + password with first/last name, Google) · Nodemailer + Gmail SMTP + React Email · Vercel (bom1) + Vercel Cron · Cloudinary (receipts, authenticated assets) · Zod · Vitest + Playwright · pnpm.

## Hard rules

1. **Money is integer cents** (`amountCents`). Never floats. Parse input with `parseAmount` (accepts "12.5L", "50k"); display with `formatLKR`.
2. **Every wedding read/write starts with `requireMember(weddingId, role)`** and every query filters by `weddingId`. Viewers never write.
3. **Totals are calculated from `payments`**, not stored.
4. **Dates:** store UTC; compute "today", "late" and "days to go" in `Asia/Colombo` with `lib/dates.ts`.
5. **Receipts/proof live in Cloudinary as `type: "authenticated"` assets.** The server picks and signs every upload (no unsigned presets). Images are reached only through `/api/files/[fileId]`, which checks membership and then redirects to a signed URL. Never store, log or email Cloudinary URLs.
6. **Emails are sent at most once:** insert into `emailLog` (unique `idempotencyKey`) before sending; never resend a row left `queued`. Send only through `lib/email/send.ts` (Gmail SMTP).
7. **Email links never change data on GET.** Show a confirm page; change on POST.
8. **Mobile first**, touch targets ≥ 44 px, cards not tables, no bottom tab bar. Check 390 px and 1280 px.
9. **Use the Kandyan tokens** from `app/globals.css`; don't invent colours.
10. **Copy:** say "wedding", never "Mangala" on its own. Amounts as "Rs. 150,000". Friendly, short sentences.
11. Add `import "server-only"` to server modules (`lib/db`, `lib/auth`, `lib/data`, `lib/actions`, `lib/permissions`). `lib/models` and pure `lib/*.ts` helpers skip it because the seed script and tests import them. No secrets in `NEXT_PUBLIC_*`.
12. **Check current library docs** before using an API (Next.js 16, Better Auth, Nodemailer and Cloudinary change often).
13. **Next.js 16.5:** read the bundled docs in `node_modules/next/dist/docs/` (see `AGENTS.md`) before using a Next.js API. Keep the `mongodb` driver on v7.

## Commands

```bash
pnpm dev          # local app
pnpm check        # lint + typecheck + unit tests
pnpm test:e2e     # Playwright (phone + desktop)
pnpm email:dev    # preview email templates (from Phase 4)
pnpm seed --email you@x   # demo wedding with you as owner (sign in once first; refuses non-local DBs)
pnpm db:up        # optional Docker MongoDB (this PC runs MongoDB as a Windows service instead)
```

## Working style

- One phase checklist item at a time (see 06-dev-workflow-and-phases.md §6), with tests, then pause for review.
- Business logic in `lib/` as pure functions with Vitest tests before the UI uses it.
- Update `docs/` in the same change when a decision changes.
