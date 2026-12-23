# 04.4 · Email Reminder System

> How MangalaMate decides which emails to send, sends each one exactly once, respects quiet hours, and lets people act ("Mark as paid") straight from their inbox.
> The *what* (types, timing, rules) is in [02-product-plan.md §7](../02-product-plan.md). This doc is the *how*.

---

## 1. Pieces

| Piece | Tool | File |
|---|---|---|
| Scheduler | Vercel Cron (`vercel.json`) | `vercel.json` |
| Job endpoint | Route Handler, protected by `CRON_SECRET` (constant-time check) | `app/api/cron/reminders/route.ts`, `lib/cron-auth.ts` |
| Job | Loads weddings, members, payments; runs the planner; sends | `lib/reminders/job.tsx` |
| Planner (who gets what today) | Pure TypeScript, unit tested | `lib/reminders/plan.ts` |
| Sender | Nodemailer over **Gmail SMTP** (the couple's own Gmail + App Password) | `lib/email/send.ts` |
| Ledger + "send once" | `emailLog` collection (unique `idempotencyKey`) | `lib/email/deliver.ts`, `lib/models/email-log.ts` |
| Templates | React Email (`react-email` package), rendered to HTML + text | `emails/*.tsx` |
| Signed links | HMAC tokens (`EMAIL_ACTION_SECRET`) | `lib/reminders/tokens.ts` |
| Action + unsubscribe pages | Confirm page + Server Action | `app/(email)/email/action`, `app/(email)/email/unsubscribe`, `lib/reminders/email-links.ts` |

---

## 2. Schedule

Vercel Cron runs in **UTC only**. Sri Lanka is **UTC+5:30**. On the free Hobby plan each cron job may run **once per day** and fires **any time within the scheduled hour**, so times below are windows.

```json
// vercel.json
{
  "regions": ["bom1"],
  "crons": [{ "path": "/api/cron/reminders", "schedule": "0 2 * * *" }]
}
```

| Job | UTC | Sri Lanka | Does |
|---|---|---|---|
| `reminders` | 02:00–02:59 daily | **07:30–08:29** | Payment coming up (7 days / 1 day), due today, overdue nudges, over-plan alerts, milestones, receipt nudges, and **on Sundays the week ahead** (D16) |

There is no separate digest or cleanup job (D16). The send window sits outside quiet hours (9 PM–7 AM). Invites and password-reset emails are sent **immediately** from Server Actions, not by cron.

**Upgrade path:** if couples want a chosen send time (e.g. 6 PM), move to Vercel Pro (per-minute cron) or Vercel Schedules, run hourly, and let the planner pick members whose preferred hour is now. The planner and ledger don't change.

Cron jobs only run on **production** deployments. Test locally by calling the endpoint yourself (see §8).

---

## 3. Protecting the job endpoint

Vercel sends `Authorization: Bearer <CRON_SECRET>` to cron paths. `isCronRequest()` compares it in constant time and refuses everything when `CRON_SECRET` isn't set. The route returns and logs counts only (`{ day, weddings, planned, sent, skipped, failed, ms }`), never names or addresses.

---

## 4. The job, step by step

```mermaid
flowchart TD
  A[Cron hits /api/cron/reminders] --> B[today = todayInColombo]
  B --> C["Find candidate payments<br/>status planned, dueDate within today-35 … today+7<br/>not snoozed, reminders on"]
  C --> D[Load weddings + members + preferences]
  D --> E["plan(): decide reminders per member<br/>(pure function)"]
  E --> F["Group per member:<br/>one email per person per day"]
  F --> G["Insert emailLog rows (status queued)<br/>unique idempotencyKey → duplicates rejected"]
  G -->|inserted| H["Send via Gmail SMTP<br/>(Nodemailer)"]
  G -->|duplicate key| S[Skip: already sent]
  H -->|ok| I[emailLog.status = sent, messageId]
  H -->|error| J[emailLog.status = failed, error; retried next run if still relevant]
```

### 4.1 The planner (`lib/reminders/plan.ts`)

A **pure function**, which makes it easy to test with fake dates:

```ts
export function plan(input: {
  today: LocalDate;                         // in Asia/Colombo
  weddings: WeddingLite[];
  payments: PaymentLite[];
  members: MemberLite[];                    // with reminder preferences + emails
  categoryTotals: Map<string, { plannedCents: number; spentCents: number }>;
  alreadySentToday: Set<string>;            // userIds who got a non-urgent email today
}): PlannedEmail[]
```

Rules it applies:

| Trigger | Condition (days = dueDate − today) | Reminder `offset` |
|---|---|---|
| Coming up | days = 7 or days = 1 (per-wedding setting, default `[7, 1]`) | `minus7`, `minus1` |
| Due today | days = 0 | `day0` |
| Overdue | days = −1, −3, then every 7 days (−10, −17, …) up to −35 | `plus1`, `plus3`, `plus10` … |
| Budget alert | category `spent + planned > planned budget` and no alert sent for this category this month | `over/<yyyy-mm>` |
| Milestone | days to wedding ∈ {180, 100, 30, 7} | `m180` … |
| Missing proof | paid ≥ 3 days ago, `attachmentCount = 0`, at most once per payment | `proof` |

Then:
1. Drop members who switched that type off, or unsubscribed from all.
2. Drop payments with `snoozedUntil > today` or reminders switched off for that payment.
3. Drop one-off items already emailed (receipt nudge per payment, over-plan per category per month, each milestone), using `emailLog.items`.
4. **Merge** everything for one member into **one email** per wedding per day. On Sundays the week ahead (due in the next 7 days, late, paid this week, missing receipts, days to go) is added, and sent even when nothing else is due, if the person wants it.
5. Viewers get the week ahead and milestones only, never payment nudges, over-plan alerts or receipt nudges (they can't change anything).
6. The safety cushion never triggers an over-plan alert: it's meant to be spent from.

### 4.2 Idempotency: never send twice

Two layers:

1. **Our ledger:** `emailLog.idempotencyKey` has a **unique index**. The key describes the *decision*, not the attempt:
   - The daily email: `daily/<weddingId>/<userId>/<yyyy-mm-dd>` (the Sunday week ahead is inside it)
   - Invite: `invite/<inviteId>` · Password reset: `reset/<sha256 of the reset token>`
   - Items inside a daily email are listed in `emailLog.items` (e.g. `pay/<paymentId>/m7`, `proof/<paymentId>`).
   If the cron fires twice, or a run is retried, the insert fails with a duplicate-key error and we skip.
2. **Send once, at most.** Gmail SMTP has no idempotency keys, so the ledger is the only guard. The row is written as `queued` **before** sending and set to `sent` or `failed` after. A row left `queued` (the function died mid-send) is **never resent automatically**: a missed reminder is better than a double one, and the next day's email repeats anything still due.

`deliver()` in `lib/email/deliver.ts` does exactly that: insert `queued` (duplicate key → `skipped`), render HTML + plain text, send through `sendMail()`, then mark `sent` with the Message-ID or `failed` with a short error (addresses removed).

Send **one at a time** (Nodemailer reuses the connection). Gmail allows about **500 recipients a day** on a personal account; one wedding sends a handful. A `failed` daily email isn't retried the same day; its items aren't counted as sent, so they return in the next day's email if still relevant.

### 4.3 Quiet hours & "one per day"

- The only scheduled send is 07:30–08:29 in Colombo. Over-plan alerts are found by the daily job, not sent the moment a late-night expense is saved, so nothing reminder-like goes out at night.
- "At most one email per day" is the daily key itself: one per person, wedding and day. Invites and password resets are the only on-demand emails, and only because someone just asked for them.

---

## 5. Email action links ("Mark as paid", "Snooze 3 days")

Email security scanners (Outlook Safe Links, Gmail) **open every link** in an email. If a GET request changed data, scanners would mark payments as paid by themselves. So:

1. The link is `https://app/email/action?t=<token>`.
2. The **token** = base64url(JSON payload) + "." + HMAC-SHA256 signature using `EMAIL_ACTION_SECRET`:
   ```json
   { "a": "mark-paid", "p": "<paymentId>", "u": "<userId>", "w": "<weddingId>", "exp": 1799999999 }
   ```
   It expires after **7 days** and only works for that one action, payment and person.
3. The page (GET) **only shows**: "Mark **Rs. 150,000** to **Shiran Photography** as paid?" with the payment details, an optional "Add proof" upload, and a big **Confirm** button.
4. **Confirm** (POST, Server Action) verifies the token again, checks the user is still an editor/owner of that wedding, then updates the payment. Using it twice is harmless (already paid → "Already marked paid on 10 Sep").
5. The token is the permission for that one action, so it works without signing in (D17). If a **different** person is signed in, show "This link was for Kasun" and change nothing. The token's person must still be an editor or owner of that wedding.
6. After confirming, the page says "It's paid!" and offers "Add the receipt", which opens Receipts with that payment's upload box.

Same pattern for **Snooze 3 days** (`snoozedUntil = today + 3`).

---

## 6. Unsubscribe

- Every reminder footer: "Email settings" (opens Settings → Your emails) · "Stop payment reminders" (editors) · "Unsubscribe from all". The links open `/email/unsubscribe?t=…`, which asks before changing anything.
- One-click (RFC 8058): `List-Unsubscribe` + `List-Unsubscribe-Post` headers point to `POST /api/email/unsubscribe?t=<token>`, which sets the preference and returns 200 (a GET there redirects to the confirm page). Gmail and Yahoo expect this for bulk senders.
- Settings → Your emails has a switch per type and "All emails"; turning things back on there clears an unsubscribe.
- Unsubscribe tokens don't expire (people find old emails), but only change email preferences.
- Password-reset and invite emails are transactional and have no unsubscribe link.

---

## 7. Templates (`emails/`)

| File | Used for |
|---|---|
| `DailyReminder.tsx` | The one daily email: payments (with "Mark as paid" / "Snooze 3 days" for editors), over-plan notes, milestone, receipt nudge, and the Sunday week ahead |
| `Invite.tsx` | "Nimali invited you to plan Nimali & Kasun's wedding budget" |
| `ResetPassword.tsx` | "Choose a new password" link (1 hour) |
| `components/EmailShell.tsx` | Ivory background, logo (PNG), red-and-gold band, white card, footer |

Email design rules:
- Max width 600 px, one column, buttons ≥ 44 px tall, Kandyan red (#8C1C13) buttons with white text.
- Web fonts are not reliable in email: Cormorant Garamond → fallback `Georgia, serif`; Plus Jakarta Sans → `Arial, sans-serif`.
- Always include a plain-text version (`render(..., { plainText: true })` from `react-email`).
- Subject lines lead with the amount and who it's for: "Rs. 150,000 to Shiran Photography is due tomorrow".
- Preview locally with `pnpm email:dev` (React Email preview server on port 3001; each template has `PreviewProps`).

---

## 8. Testing & running locally

```bash
# Planner and token tests with fixed dates (the most important tests in the app)
pnpm vitest run tests/unit/reminders-plan.test.ts tests/unit/reminder-tokens.test.ts

# Run the job against your local DB (emails print in the server log while EMAIL_DRY_RUN=true)
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

- In development, keep `EMAIL_DRY_RUN=true` to log emails instead of sending them. To try a real send, turn dry run off and send only to your own address.
- With dry run on, setting `EMAIL_OUTBOX_DIR` also appends each email to `<dir>/outbox.jsonl`. Only the Playwright server sets it (`.e2e-outbox/`, git-ignored), so the e2e test can open invite and "Mark as paid" links.
- Planner tests cover: 7-day / 1-day / day-of / overdue chain; the wedding's own reminder days; snoozed; reminders off; viewers get no nudges; two payments merged into one email; items already sent aren't repeated; over-plan once a month (not the cushion); receipt nudge window; 100-day milestone; Sunday week ahead; time-zone edge (02:00 UTC = 07:30 Colombo, same calendar day).
- Playwright covers: the cron route refuses a missing secret; a payment due tomorrow → email → "Mark as paid" → "It's paid!"; a second run the same day sends nothing.

---

## 9. Monitoring

- Each job returns and logs `{ planned, sent, skipped, failed, ms }`. Watch Vercel function logs.
- Bounces come back to the Gmail inbox as "Delivery Status Notification" emails; check it now and then. (No bounce webhook: Gmail SMTP has none, and a personal app doesn't need one.)
- Alert yourself if `failed > 0` two days in a row (simple email to the developer from the job itself).
- No domain setup needed: mail is sent by Gmail itself from a real @gmail.com address, so SPF/DKIM already pass. Ask the couple to mark the first email "Not spam" if it lands there.
- If Google blocks the sign-in (it can flag logins from an unusual place, such as a server in Mumbai), it emails a security alert to that Gmail account. Approve it, or create a new App Password.
