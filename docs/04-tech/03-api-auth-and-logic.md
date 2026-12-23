# 04.3 · Auth, Permissions, Server Actions & Business Logic

> How people sign in, who can do what, how data changes, and the Sri Lankan money logic (lakhs, "++", payers).

---

## 1. Sign-in (Better Auth)

**Method:** email + password (with first and last name). Nothing else: no Google sign-in (decision D12).

| Page | What it does |
|---|---|
| `/register` | First name, last name, email, password (8–128 characters, Show/Hide button). Signs straight in, then `/home` → onboarding |
| `/sign-in` | Email + password, "Forgot password?", link to register |
| `/forgot-password` | Emails a reset link (1 hour). Always says "if there's an account…", so it never reveals who has one |
| `/reset-password?token=…` | New password typed twice. A reset **signs out every other device**. Used or expired links show "ask for a new one" |

Decisions: **no email verification step** (personal app for one couple; turn on `requireEmailVerification` if it ever opens to the public). Form rules live in `lib/validation/auth.ts` (Zod, unit tested) and run in the browser before calling Better Auth; Better Auth checks the password length again on the server. Error codes become friendly sentences with `authErrorMessage`.

```ts
// lib/auth.ts (shortened)
export const auth = betterAuth({
  database: mongodbAdapter(authDb()),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    requireEmailVerification: false,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => sendResetPasswordEmail({ to: user.email, firstName: user.firstName, url }),
  },
  user: {
    additionalFields: {
      firstName: { type: "string", required: false, input: true },
      lastName: { type: "string", required: false, input: true },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 30 },          // 30 days: couples use this for months
  plugins: [nextCookies()],                            // nextCookies must be the LAST plugin
});
```

```ts
// app/api/auth/[...all]/route.ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
export const { GET, POST } = toNextJsHandler(auth);
```

```ts
// lib/auth-client.ts  (Client Components)
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";
export const authClient = createAuthClient({ plugins: [inferAdditionalFields<typeof auth>()] });
// authClient.signUp.email({ email, password, name: "Nimali Perera", firstName, lastName })
// authClient.signIn.email({ email, password, rememberMe: true })
// authClient.requestPasswordReset({ email, redirectTo: "/reset-password" })
// authClient.resetPassword({ newPassword, token })
```

`user.name` is kept as "First Last" for Better Auth and anything that expects one name; greetings use `firstName`.

**Check every API call against current Better Auth docs when building**: plugin import paths change between versions.

### Getting the session on the server

```ts
// lib/session.ts
import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}
```

### `proxy.ts` (Next.js 16's renamed middleware)

Only a **fast, optimistic** check: does a session cookie exist? If not, redirect `/onboarding` and `/w/*` to `/sign-in`. It **does not** replace the real checks in pages and actions (cookies can be faked; the database check in `requireMember` is the real gate).

```ts
// proxy.ts
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ["/onboarding", "/w/:path*"] };
```

---

## 2. Roles & permissions

| Action | Owner | Editor | Viewer |
|---|:-:|:-:|:-:|
| See budget, payments, receipts | ✅ | ✅ | ✅ |
| Add / edit expenses, mark paid, upload proof | ✅ | ✅ | — |
| Add / edit vendors, events, categories, plan amounts | ✅ | ✅ | — |
| Change total budget, payers, "++" rates | ✅ | ✅ | — |
| Invite or remove people, change roles | ✅ | — | — |
| Export, delete wedding | ✅ | — | — |
| Own email reminder settings | ✅ | ✅ | ✅ |

Typical setup: the couple are **owners**, parents are **editors** (they pay and upload slips), aunts and planners are **viewers**.

```ts
// lib/permissions.ts
import "server-only";
type Role = "owner" | "editor" | "viewer";
const rank: Record<Role, number> = { viewer: 1, editor: 2, owner: 3 };

export async function requireMember(weddingId: string, min: Role = "viewer") {
  const user = await requireUser();
  const member = await Member.findOne({ weddingId, userId: user.id }).lean();
  if (!member || rank[member.role] < rank[min]) notFound();   // 404, not 403: don't reveal the wedding exists
  return { user, member };
}
```

**Golden rule:** every Server Component data read, Server Action and Route Handler that touches wedding data starts with `requireMember(weddingId, …)`, and every query includes `weddingId`. A Vitest test ("permissions.spec.ts") calls each action as a viewer and as a stranger and expects failure.

---

## 3. Server Actions (all writes)

Pattern for every action:

```ts
// lib/actions/payments.ts
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";

// lib/validation/payment.ts (shared with the form, unit tested)
export const addPaymentSchema = z.object({
  categoryId: z.string().regex(/^[a-f0-9]{24}$/),
  amountCents: z.number().int().min(100),     // the form parses "50k" / "12.5L" with parseAmount
  status: z.enum(["paid", "advance", "due"]), // "advance" = paid, labelled "Advance"; "due" = planned
  date: z.string(),                           // "YYYY-MM-DD": paid date (not in the future) or due date (within 5 years)
  label: z.string().max(80).optional(),       // empty → "Payment" / "Advance" / "Balance"
  payerKey: z.string(),                       // a payer key or "shared" (split equally, stored in `split`)
  note: z.string().max(500).optional(),
});

// lib/actions/payments.ts
export async function addPayment(weddingId: string, input: unknown) {
  const { user } = await requireMember(weddingId, "editor");    // 1. authorise
  const parsed = addPaymentSchema.safeParse(input);             // 2. validate
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  // 3. business rules: category belongs to this wedding, payer is one of its payers or "shared"
  // 4. write (Phase 2: + link attachments, bump attachmentCount, write activity row)
  revalidatePath(`/w/${weddingId}`, "layout");                  // 5. revalidate
  return { ok: true, data: { message: "Rs. 150,000 for Photography & video is saved." } };
}
```

Actions return `{ ok: true, data } | { ok: false, error, fields? }` (`lib/actions/result.ts`; `fields` = one message per form field) with friendly messages ("That amount looks too big. Did you mean Rs. 1,250,000?"). They never throw to the user.

### Action list (MVP)

| Area | Actions |
|---|---|
| Onboarding | `createWedding` (wedding + member + categories from template + events) |
| Budget | `updateTotalBudget` (difference goes to the safety cushion, `retotal`), `updateCategoryPlan` (optionally from the cushion, `replan`), `addCategory`, `hideCategory`, `reorderCategories` |
| Payments | `addPayment`, `updatePayment`, `markPaid`, `markPlanned`, `deletePayment`, `restorePayment`, `snoozePayment` |
| Vendors | `addVendor` (with optional schedule: advance + instalments + balance → creates planned payments), `updateVendor`, `deleteVendor` |
| Proof | `linkAttachment`, `unlinkAttachment`, `setAttachmentKind`, `deleteAttachment` |
| Venue | `saveVenueQuote`, `chooseVenueQuote` (updates the Venue category plan if the couple agrees) |
| Events | `addEvent`, `updateEvent`, `deleteEvent` |
| Sharing | `createInvite`, `revokeInvite`, `acceptInvite`, `changeRole`, `removeMember` |
| Settings | `updateReminderPrefs`, `updatePayers`, `updateTaxDefaults` |

---

## 4. Route Handlers (outside the app)

| Route | Method | Purpose | Guard |
|---|---|---|---|
| `/api/auth/[...all]` | GET/POST | Better Auth | Better Auth |
| `/api/cron/reminders` | GET | Daily reminder job | `Authorization: Bearer ${CRON_SECRET}` |
| `/api/files/[fileId]?v=thumb\|full\|download` | GET | Redirects to a signed Cloudinary URL for that size | Signed in + member of the file's wedding (else 401 / 404) |
| `/api/email/unsubscribe` | POST | One-click unsubscribe (`List-Unsubscribe-Post`) | Signed token |
| `/email/action` (page) | GET shows, POST does | "Mark as paid" / "Snooze" from email | Signed token **+** confirm button |
| `/api/export/[weddingId]` | GET | CSV / PDF / receipts ZIP | `requireMember(…, "owner")` |

---

## 5. Receipt & proof uploads (Cloudinary)

Signing and finishing an upload are **Server Actions** in `lib/actions/files.ts` (`startUpload`, `finishUpload`, plus `attachToPayment`, `setFileKind`, `removeFile`), not API routes (D14). The browser side is `lib/upload-client.ts`; the UI is `components/app/ProofPicker.tsx`. `lib/cloudinary.ts` is the source of truth for the exact Cloudinary calls; the snippet below is the idea.

```mermaid
sequenceDiagram
  participant P as Phone (Add expense)
  participant N as Next.js
  participant C as Cloudinary
  participant M as MongoDB
  P->>P: Compress photo (≤1600px, JPEG/WebP, ~300 KB), strip location data
  P->>N: startUpload(weddingId, {contentType, size})
  N->>N: requireMember(editor), check type & size,<br/>choose public_id mangalamate/w/<weddingId>/a/<random>
  N-->>P: {signature, timestamp, apiKey, cloudName, public_id, type: "authenticated"}
  P->>C: Upload directly to api.cloudinary.com/v1_1/<cloud>/image/upload
  C-->>P: Upload response (public_id, version, format, bytes, signature)
  P->>N: finishUpload(weddingId, {upload response, kind, paymentId?})
  N->>N: Verify response signature (verify_api_response_signature),<br/>public_id is in this wedding's folder, type authenticated, format, size
  N->>M: Insert attachment {paymentId: null}
  P->>N: addPayment(... attachmentIds)
  N->>M: Link attachments, attachmentCount = n
```

```ts
// lib/cloudinary.ts
import "server-only";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export function signUpload(weddingId: string) {
  const timestamp = Math.round(Date.now() / 1000);
  const params = {
    timestamp,
    public_id: `mangalamate/w/${weddingId}/a/${crypto.randomUUID()}`,
    type: "authenticated",                       // private: no public delivery URL
    allowed_formats: "jpg,jpeg,png,webp,heic,pdf",
    tags: `wedding_${weddingId}`,
  };
  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return { ...params, signature, apiKey: process.env.CLOUDINARY_API_KEY, cloudName: process.env.CLOUDINARY_CLOUD_NAME };
}

// Signed delivery URL for an authenticated asset, with a size transformation
export function fileUrl(a: AttachmentDoc, size: "thumb" | "full") {
  return cloudinary.url(a.cloudinary.publicId, {
    resource_type: "image",
    type: "authenticated",
    sign_url: true,
    version: a.cloudinary.version,
    transformation: size === "thumb"
      ? [{ width: 300, height: 400, crop: "fill", page: 1 }, { fetch_format: "auto", quality: "auto" }]
      : [{ width: 1600, crop: "limit", page: 1 }, { fetch_format: "auto", quality: "auto" }],
  });
}

// Time-limited download of the original (expires after 1 hour by default)
export const downloadUrl = (a: AttachmentDoc) =>
  cloudinary.utils.private_download_url(a.cloudinary.publicId, a.cloudinary.format, {
    type: "authenticated", attachment: true,
  });
```

Rules:
- **Every parameter sent to Cloudinary must be signed by the server.** Never create an *unsigned* upload preset, because anyone could then upload to the account.
- PDFs and HEIC photos are delivered as JPEG (`format: "jpg"`, PDF page 1), so every thumbnail is a normal image.
- Activity: `attachment.added` / `attachment.removed` rows; a payment's `attachmentCount` is recounted on every link, unlink and removal (`lib/attachments.ts`).
- Allowed: JPEG, PNG, WebP, HEIC, PDF. Max **10 MB** after compression; max **5 files** per payment. Cloudinary turns HEIC into JPEG/WebP on delivery (`fetch_format: "auto"`), so iPhone photos just work.
- Compress in the browser anyway (`browser-image-compression`): it saves the couple's mobile data and Cloudinary storage.
- `<img src="/api/files/<id>?v=thumb">`: our route runs `requireMember`, then answers with a **302 redirect** to the signed URL and `Cache-Control: private, no-store`. The signed URL is never stored, logged or sent in emails.
- **Know the limit:** a signed URL for an authenticated asset stops people *guessing* or *changing* URLs, but it **does not expire** on its own (expiring token URLs are a paid Cloudinary feature). That's acceptable here because only members ever receive one. Downloads use `private_download_url`, which expires after 1 hour.
- **PDFs on the free plan:** Cloudinary blocks PDF (and ZIP) delivery on free accounts by default. Turn on **Settings → Security → "Allow delivery of PDF and ZIP files"**, or PDF contracts won't open. PDF thumbnails use `page: 1`.
- A nightly job deletes attachments with `paymentId: null` older than 24 hours (abandoned uploads), from both Cloudinary (`cloudinary.uploader.destroy(publicId, { type: "authenticated" })`) and MongoDB.
- **Later:** read the amount and date from the image (Cloudinary's OCR add-on or a vision model) and suggest it.

---

## 6. Business logic (`lib/`, pure functions, 100% unit tested)

### 6.1 Amounts: `lib/money.ts`

Sri Lankans talk in lakhs. Every amount box accepts:

| Input | Means | Cents |
|---|---|---|
| `50000` | Rs. 50,000 | 5,000,000 |
| `12.5L` / `12.5 lakh` / `12.5 lakhs` | Rs. 1,250,000 | 125,000,000 |
| `1.2M` / `1.2 mn` | Rs. 1,200,000 | 120,000,000 |
| `50k` | Rs. 50,000 | 5,000,000 |
| `Rs. 1,50,000` (Indian grouping) | Rs. 150,000 | 15,000,000 |

```ts
export function parseAmount(raw: string): number | null   // → cents, or null if not understood
export function formatLKR(cents: number, opts?: { decimals?: boolean }): string  // "Rs. 1,250,000"
export function toLakhs(cents: number): string            // "12.5 lakhs" (helper text under inputs)
```
Display uses **international grouping** (`1,250,000`) as in the design, with "12.5 lakhs" helper text. Use `Intl.NumberFormat("en-LK")`.

Guard rails: reject zero and negative values; warn (don't block) above Rs. 50,000,000 ("Did you mean…?").

### 6.2 Venue "++" calculator: `lib/venue.ts`

Hotels quote "Rs. 5,200 ++" = plus service charge, plus taxes on top.

```ts
export function venueTotal(q: { platePriceCents: number; guests: number; pricing: "plus-plus" | "nett";
                               serviceChargePct: number; taxPct: number; extrasCents?: number }) {
  const base = q.platePriceCents * q.guests;
  const total = q.pricing === "nett"
    ? base
    : Math.round(base * (1 + q.serviceChargePct / 100) * (1 + q.taxPct / 100));
  return { baseCents: base, totalCents: total + (q.extrasCents ?? 0), perGuestCents: Math.round(total / q.guests) };
}

export function guestsThatFit(budgetCents: number, q: Omit<Parameters<typeof venueTotal>[0], "guests">): number
```

Test case from the design: 5,200 × 320 at 10% + 18% → **Rs. 2,159,872**; with a Rs. 2,000,000 plan → **296 guests fit**.

> **Tax rates change.** Service charge, VAT and SSCL rates in Sri Lanka have changed several times. Defaults (10% / 18%) live in one place (`wedding.taxDefaults`), are editable per quote, and the UI says "Check the rates on your hotel's quote". Some hotels apply tax on base + service charge (compounded, as above); others apply both to the base. Offer a "How does your hotel calculate?" toggle in V1 if couples report differences.

### 6.3 Budget templates: `lib/budget-templates.ts`

```ts
export const templates: Record<WeddingStyle, { categories: { key; name; icon; pct }[]; events: EventKind[] }>
export function buildCategories(style, totalBudgetCents): Category[]   // pct → cents, remainder goes to buffer
```
Default split (Sinhala Buddhist): venue 40, liquor 6, photo 10, décor 7, bride 8, groom 3, jewellery 6, music 4, rituals 2, cake 2, invitations 2, transport 2, gifts 1, honeymoon 2, buffer 5. Other styles adjust (e.g. Muslim: no liquor, add mehendi; Tamil Hindu: add thali/rituals, more jewellery). Rounding must make the categories add up **exactly** to the total.

### 6.4 Payer totals: `lib/payers.ts`

```ts
export function payerTotals(payments, payers): { key; label; paidCents; plannedCents; sharePct }[]
```
Shared payments use their `split`; if `split` is missing, divide equally among the wedding's payers (the last payer takes the leftover cents).

### 6.5 Vendor schedule builder

`buildSchedule({ contractCents, advanceCents, instalments: [{label, pct | cents, dueDate}], balanceDueDate })` → planned payments whose total equals the contract. Used by "Add vendor" (pick "Advance + 2 instalments + balance").

### 6.6 Dates: `lib/dates.ts`

```ts
export const TZ = "Asia/Colombo";
export function todayInColombo(): Date               // local date at 00:00
export function daysUntil(date: Date): number        // "142 days to go"
export function dueState(p): "paid" | "late" | "today" | "soon" | "later"   // soon = within 7 days
```
Use `date-fns` + `@date-fns/tz` (or Temporal when stable). Never `new Date().getDate()` on the server: Vercel runs in UTC.

---

## 7. Errors, loading & empty states

- `app/(app)/w/[weddingId]/error.tsx`: Mate the elephant says "Something went wrong. Your data is safe." plus a retry button.
- `loading.tsx` per route with skeleton cards in sandal colour (no spinners on full pages).
- `not-found.tsx` for unknown weddings, vendors and payments.
- Optimistic UI (`useOptimistic`) for **Mark paid** and **filter chips** so the phone feels instant.
- Log server errors with the `weddingId` and action name; **never** log amounts with names, or email addresses.

---

## 8. Security checklist

- [ ] `requireMember` in every read and write; queries always include `weddingId`
- [ ] Zod validation on every action and route input
- [ ] Email links: HMAC-signed (`EMAIL_ACTION_SECRET`), expire after 7 days, single purpose, and change data only after a POST confirm
- [ ] Invite tokens stored as SHA-256 hashes, expire after 14 days
- [ ] Receipts uploaded as Cloudinary `authenticated` assets only; URLs handed out only by the membership-checked route; upload presets that allow unsigned uploads are **off**
- [ ] Rate limits: sign-in and password-reset requests (Better Auth's built-in limits are on; tighten to 5 per hour per email for resets), uploads (30 per hour per user), invites (20 per day per wedding)
- [ ] Security headers in `next.config.ts`: CSP, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self)`
- [ ] `server-only` imported in all server modules; no secrets in `NEXT_PUBLIC_*`
- [ ] Dependency updates weekly (Dependabot or Renovate)
