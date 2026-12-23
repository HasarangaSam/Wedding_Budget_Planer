# 04.4 · Email Reminder System

> How MangalaMate decides which emails to send, sends each one exactly once, respects quiet hours, and lets people act ("Mark as paid") straight from their inbox.
> The *what* (types, timing, rules) is in [02-product-plan.md §7](../02-product-plan.md). This doc is the *how*.

---

## 1. Pieces

| Piece | Tool | File |
|---|---|---|
| Scheduler | Vercel Cron (`vercel.json`) | `vercel.json` |
| Job endpoints | Route Handlers, protected by `CRON_SECRET` | `app/api/cron/*/route.ts` |
| Planner (who gets what today) | Pure TypeScript, unit tested | `lib/reminders/plan.ts` |
| Sender | Nodemailer over **Gmail SMTP** (the couple's own Gmail + App Password) | `lib/email/send.ts`, `lib/reminders/send.ts` |
| Ledger | `emailLog` collection (unique `idempotencyKey`) | `lib/models/email-log.ts` |
| Templates | React Email, rendered to HTML + text with `@react-email/render` | `emails/*.tsx` |
| Signed links | HMAC tokens (`EMAIL_ACTION_SECRET`) | `lib/reminders/tokens.ts` |
| Action page | Confirm page + Server Action | `app/email/action/page.tsx` |

---

## 2. Schedule

Vercel Cron runs in **UTC only**. Sri Lanka is **UTC+5:30**. On the free Hobby plan each cron job may run **once per day** and fires **any time within the scheduled hour**, so times below are windows.

```json
// vercel.json
{
  "crons": [
    { "path": "/api/cron/reminders", "schedule": "0 2 * * *" },
    { "path": "/api/cron/digest",    "schedule": "0 3 * * 0" },
    { "path": "/api/cron/cleanup",   "schedule": "0 20 * * *" }
  ]
}
```

| Job | UTC | Sri Lanka | Does |
|---|---|---|---|
| `reminders` | 02:00–02:59 daily | **07:30–08:29** | Payment coming up (7 days / 1 day), due today, overdue nudges, budget alerts, milestones, missing-proof nudges |
| `digest` | 03:00–03:59 Sunday | **08:30–09:29** | Weekly digest to members who want it |
| `cleanup` | 20:00–20:59 daily | 01:30–02:29 | Delete abandoned uploads, hard-delete soft-deleted items older than 30 days, release `queued` emails stuck > 1 hour |

All send windows sit outside quiet hours (9 PM–7 AM). Invites and password-reset emails are sent **immediately** from Server Actions, not by cron.

**Upgrade path:** if couples want a chosen send time (e.g. 6 PM), move to Vercel Pro (per-minute cron) or Vercel Schedules (any IANA timezone, every 15 minutes on Hobby), run hourly, and let the planner pick members whose preferred hour is now. The planner and ledger don't change.

Cron jobs only run on **production** deployments. Test locally by calling the endpoint yourself (see §8).

---

## 3. Protecting the job endpoints

Vercel sends `Authorization: Bearer <CRON_SECRET>` to cron paths.

```ts
// app/api/cron/reminders/route.ts
import { runReminderJob } from "@/lib/reminders/job";

export const maxDuration = 60;            // seconds; raise if weddings grow
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const report = await runReminderJob({ now: new Date() });
  return Response.json(report);          // { planned, sent, skipped, failed }
}
```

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
3. **Merge** everything for one member into **one email** ("3 payments need you this week"). Due-today and overdue items make it urgent (urgent emails still send even if a digest went out today).
4. Viewers get the digest and milestones only, never payment nudges (they can't mark anything paid).

### 4.2 Idempotency: never send twice

Two layers:

1. **Our ledger:** `emailLog.idempotencyKey` has a **unique index**. The key describes the *decision*, not the attempt:
   - Single item: `payment-due/<paymentId>/<offset>/<userId>`
   - Merged daily email: `daily/<weddingId>/<userId>/<yyyy-mm-dd>`
   - Digest: `digest/<weddingId>/<userId>/<yyyy-Www>`
   If the cron fires twice, or a run is retried, the insert fails with a duplicate-key error and we skip.
2. **Send once, at most.** Gmail SMTP has no idempotency keys, so the ledger is the only guard. The row is written as `queued` **before** sending and set to `sent` or `failed` after. A row left `queued` (the function died mid-send) is **never resent automatically**: a missed reminder is better than a double one, and the next day's email repeats anything still due.

```ts
// lib/reminders/send.ts
import { sendMail } from "@/lib/email/send";      // Nodemailer + Gmail SMTP
import { render } from "@react-email/render";

export async function deliver(email: PlannedEmail) {
  try {
    await EmailLog.create({ idempotencyKey: email.key, status: "queued", /* … */ });
  } catch (e) {
    if (isDuplicateKey(e)) return "skipped";
    throw e;
  }
  try {
    const html = await render(email.template);
    const text = await render(email.template, { plainText: true });
    const { id } = await sendMail({ to: email.to, subject: email.subject, html, text,
      headers: {
        "List-Unsubscribe": `<${email.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      } });
    await EmailLog.updateOne({ idempotencyKey: email.key }, { status: "sent", messageId: id, sentAt: new Date() });
    return "sent";
  } catch (e) {
    await EmailLog.updateOne({ idempotencyKey: email.key }, { status: "failed", error: String(e) });
    return "failed";
  }
}
```

Send **one at a time** (Nodemailer reuses the connection). Gmail allows about **500 recipients a day** on a personal account; one wedding sends a handful. A `failed` row is retried next run by deleting it first **only if** the reminder is still relevant (e.g. the payment is still unpaid).

### 4.3 Quiet hours & "one per day"

- Cron windows are already inside 07:30–09:30, so quiet hours only matter for emails sent **on demand** (budget alerts triggered by a late-night expense). Those are written to `emailLog` with `sendAfter = next 07:30` and sent by the next `reminders` run.
- "At most one non-urgent email per day" = the planner checks `alreadySentToday` (from `emailLog`, by userId, today in Colombo) and holds non-urgent items until tomorrow's merged email.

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
5. If the person is signed in as a different user, show a friendly "This link was for Kasun" message.

Same pattern for **Snooze 3 days** (`snoozedUntil = today + 3`).

---

## 6. Unsubscribe

- Every email footer: "Email settings" (opens Settings → Reminders) · "Unsubscribe from payment reminders" · "Unsubscribe from all".
- One-click (RFC 8058): `List-Unsubscribe` + `List-Unsubscribe-Post` headers point to `POST /api/email/unsubscribe?t=<token>`, which sets the preference and returns 200. Gmail and Yahoo expect this for bulk senders.
- Unsubscribe tokens don't expire (people find old emails), but only change email preferences.
- Password-reset and invite emails are transactional and have no unsubscribe link.

---

## 7. Templates (`emails/`)

| File | Used for |
|---|---|
| `DailyReminder.tsx` | Merged payments due / coming up / overdue (matches the EmailReminder board in the design) |
| `WeeklyDigest.tsx` | Week ahead, spent this week, missing proof, days to go |
| `BudgetAlert.tsx` | Category over plan, with "Rebalance" button |
| `Milestone.tsx` | 180 / 100 / 30 / 7 days, progress ring as an image-free table |
| `Invite.tsx` | "Kasun invited you to plan your wedding budget" |
| `ResetPassword.tsx` | "Choose a new password" link (1 hour) |
| `components/EmailShell.tsx` | Ivory background, Liyawela band (as a small PNG, since email clients don't support SVG reliably), lotus divider, footer |

Email design rules:
- Max width 600 px, one column, buttons ≥ 44 px tall, Kandyan red (#8C1C13) buttons with white text.
- Web fonts are not reliable in email: Cormorant Garamond → fallback `Georgia, serif`; Plus Jakarta Sans → `Arial, sans-serif`.
- Always include a plain-text version (React Email `render(..., { plainText: true })`).
- Subject lines lead with the amount and vendor: "Rs. 150,000 to Shiran Photography is due next Tuesday".
- Preview locally with `pnpm email:dev` (React Email preview server).

---

## 8. Testing & running locally

```bash
# Unit tests for the planner with fixed dates (most important tests in the app)
pnpm test lib/reminders

# Run the job against your local DB (emails print in the server log while EMAIL_DRY_RUN=true)
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

- In development, keep `EMAIL_DRY_RUN=true` to log emails instead of sending them. To try a real send, set the Gmail variables, turn dry run off, and send only to your own address.
- Planner test cases to cover: 7-day / 1-day / day-of / overdue chain; snoozed; reminders off; viewer gets no nudges; two payments merged into one email; job run twice → second run sends 0; wedding-day milestone; time-zone edge (02:00 UTC = 07:30 Colombo, same calendar day).

---

## 9. Monitoring

- Each job returns and logs `{ planned, sent, skipped, failed, ms }`. Watch Vercel function logs.
- Bounces come back to the Gmail inbox as "Delivery Status Notification" emails; check it now and then. (No bounce webhook: Gmail SMTP has none, and a personal app doesn't need one.)
- Alert yourself if `failed > 0` two days in a row (simple email to the developer from the job itself).
- No domain setup needed: mail is sent by Gmail itself from a real @gmail.com address, so SPF/DKIM already pass. Ask the couple to mark the first email "Not spam" if it lands there.
- If Google blocks the sign-in (it can flag logins from an unusual place, such as a server in Mumbai), it emails a security alert to that Gmail account. Approve it, or create a new App Password.
