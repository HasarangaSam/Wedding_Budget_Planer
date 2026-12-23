# 04.2 · MongoDB Data Model

> Every collection, field and index MangalaMate needs, plus the rules that keep the data safe and correct.
> Database name: `mangalamate`. ODM: Mongoose. Region: Atlas `ap-south-1` (Mumbai).

---

## 1. Big picture

```mermaid
erDiagram
  USER ||--o{ MEMBER : "belongs to weddings as"
  WEDDING ||--o{ MEMBER : has
  WEDDING ||--o{ INVITE : sends
  WEDDING ||--o{ EVENT : has
  WEDDING ||--o{ CATEGORY : "budget split into"
  WEDDING ||--o{ VENDOR : books
  WEDDING ||--o{ PAYMENT : tracks
  WEDDING ||--o{ ATTACHMENT : stores
  WEDDING ||--o{ GIFT : receives
  WEDDING ||--o{ CHECKLIST_ITEM : plans
  WEDDING ||--o{ ACTIVITY : logs
  CATEGORY ||--o{ PAYMENT : groups
  VENDOR ||--o{ PAYMENT : "schedule of"
  EVENT ||--o{ PAYMENT : "optional tag"
  PAYMENT ||--o{ ATTACHMENT : "proof"
  WEDDING ||--o{ EMAIL_LOG : "reminders sent"
```

### Modelling rules

1. **Every document carries `weddingId`** (except auth collections). Every query filters by it. This is what keeps one couple's data away from another's.
2. **One `payments` collection for everything that costs money.** A quick expense, a vendor advance and a future balance are all payments; they differ by `status` and whether `vendorId` is set. This makes "spent", "due" and "upcoming" one simple query each.
3. **Totals are calculated, not stored.** "Spent in Photography" is an aggregation over payments. The only stored budget numbers are what the couple *plans* (`category.plannedCents`, `wedding.totalBudgetCents`). No totals drifting out of sync.
4. **Money = integer cents** (`amountCents`). Rs. 150,000 → `15000000`. Use `Number` (safe up to 9 quadrillion cents).
5. **Soft delete** for things people might regret deleting (payments, vendors, attachments): `deletedAt: Date | null`. A nightly job hard-deletes after 30 days.
6. **Timestamps** on every schema: `{ timestamps: true }` → `createdAt`, `updatedAt`.
7. **References by `ObjectId`**, not embedding, for anything listed or filtered on its own (payments, vendors). **Embed** small fixed things (event address, reminder preferences, payer split).

---

## 2. Auth collections (managed by Better Auth)

Better Auth's MongoDB adapter creates and owns these. **Don't write to them directly**; use the Better Auth API.

| Collection | Holds |
|---|---|
| `user` | id, name ("First Last"), **firstName**, **lastName**, email, emailVerified, image |
| `session` | session token, userId, expiresAt, ipAddress, userAgent |
| `account` | sign-in methods: `credential` (password, stored as a hash by Better Auth) |
| `verification` | password-reset tokens |

App data links to a user with `userId` (the Better Auth user id, stored as a string).

---

## 3. App collections

### 3.1 `weddings`

```ts
{
  _id: ObjectId,
  coupleNames: { partnerA: "Nimali", partnerB: "Kasun" },
  style: "sinhala-buddhist" | "tamil-hindu" | "muslim" | "christian" | "mixed" | "custom",
  weddingDate: Date,            // main day, stored as UTC midnight of the local date
  poruwaTime?: "10:42",         // nekath time, display only
  timeZone: "Asia/Colombo",
  currency: "LKR",
  totalBudgetCents: 500000000,
  guestEstimate: 320,
  payers: [                     // who shares the cost; labels editable
    { key: "bride", label: "Bride's family", color: "kandyan-red" },
    { key: "groom", label: "Groom's family", color: "antique-gold" },
    { key: "couple", label: "The couple", color: "betel-green" }
  ],
  createdBy: "userId",
  archivedAt?: Date,
  createdAt, updatedAt
}
```

### 3.2 `members`

Who can see and change a wedding.

```ts
{
  _id, weddingId, userId,
  role: "owner" | "editor" | "viewer",
  displayName: "Kasun",
  side?: "bride" | "groom" | "couple" | "planner",
  reminders: {                  // per-person email preferences
    payments: true,             // 7-day, 1-day, on-the-day, overdue
    digest: true,               // Sunday summary
    budgetAlerts: true,
    milestones: true,
    missingProof: true
  },
  unsubscribedAllAt?: Date,
  createdAt, updatedAt
}
```
Indexes: `{ weddingId: 1, userId: 1 }` **unique**; `{ userId: 1 }`.

### 3.3 `invites`

```ts
{ _id, weddingId, email, role: "editor" | "viewer", side?: "bride" | "groom" | "couple" | "planner", tokenHash, invitedBy, expiresAt, acceptedAt?, revokedAt? }
```
Store only a **SHA-256 hash** of the token; the raw token is in the email link (`/invite/<token>`). The link works for 7 days, once, and only for the invited email address. A new invite to the same email revokes the old one; at most 10 can wait at once. Indexes: `{ tokenHash: 1 }` unique; `{ weddingId: 1, email: 1 }`. Expired rows are harmless and stay.

### 3.4 `events`

```ts
{
  _id, weddingId,
  kind: "engagement" | "wedding" | "homecoming" | "mehendi" | "church" | "nikah" | "other",
  title: "Homecoming",
  date: Date, startTime?: "18:30",
  venue?: { name: "Queen's Hotel", city: "Kandy" },
  guestCount?: 180,
  sortOrder: 2
}
```
Index: `{ weddingId: 1, date: 1 }`.

### 3.5 `categories`

```ts
{
  _id, weddingId,
  key: "venue" | "liquor" | "photo" | "decor" | "bride" | "groom" | "jewellery" | "music"
     | "rituals" | "cake" | "invitations" | "transport" | "gifts" | "honeymoon" | "buffer" | "custom",
  name: "Photography & video",
  icon: "camera",               // icon name from components/icons
  plannedCents: 50000000,
  sortOrder: 3,
  hidden: false
}
```
Created from `lib/budget-templates.ts` during onboarding (default split in [02-product-plan.md](../02-product-plan.md)). Index: `{ weddingId: 1, sortOrder: 1 }`.

### 3.6 `vendors`

```ts
{
  _id, weddingId, categoryId,
  name: "Shiran Photography",
  contact?: { person: "Shiran", phone: "+94 77 …", email?, whatsapp? },
  packageName?: "Gold package",
  contractCents: 50000000,      // agreed total
  eventIds: [ObjectId],         // which events they serve
  notes?: string,
  status: "considering" | "booked" | "done",
  deletedAt?: Date
}
```
Index: `{ weddingId: 1, categoryId: 1 }`.

### 3.7 `payments` (the heart of the app)

```ts
{
  _id, weddingId,
  categoryId: ObjectId,
  vendorId?: ObjectId,          // empty for quick expenses
  eventId?: ObjectId,
  label: "Advance",             // "2nd payment", "Saree", "Poruwa flowers"
  amountCents: 15000000,
  status: "planned" | "paid",   // "late" and "due soon" are worked out from dueDate, never stored
  dueDate?: Date,               // required when planned
  paidAt?: Date,                // required when paid
  payerKey: "groom",            // matches wedding.payers[].key, or "shared"
  split?: [{ payerKey: "bride", cents: 7500000 }, { payerKey: "groom", cents: 7500000 }],  // only when shared
  method?: "bank-transfer" | "cash" | "card" | "cheque" | "online",
  reference?: "TRX 88213",      // bank ref, cheque number
  attachmentCount: 1,           // kept in sync when files are added/removed (for "missing proof" queries)
  snoozedUntil?: Date,          // from the email "Snooze" button
  note?: string,
  createdBy: "userId", paidMarkedBy?: "userId",
  deletedAt?: Date
}
```

Indexes:
- `{ weddingId: 1, status: 1, dueDate: 1 }`: payments page, upcoming lists
- `{ weddingId: 1, categoryId: 1 }`: category totals
- `{ weddingId: 1, vendorId: 1, dueDate: 1 }`: vendor schedule
- `{ status: 1, dueDate: 1 }`: **the reminder job** scans across all weddings
- `{ weddingId: 1, status: 1, attachmentCount: 1 }`: missing-proof list

Validation (Zod and Mongoose both):
- `amountCents > 0`
- `status === "planned"` → `dueDate` required
- `status === "paid"` → `paidAt` required
- a `split` must add up to `amountCents`

### 3.8 `attachments` (receipts & proof)

The file lives in **Cloudinary as an authenticated (private) asset**; MongoDB keeps only the details.

```ts
{
  _id, weddingId,
  paymentId?: ObjectId,         // null while uploaded but not yet linked
  vendorId?: ObjectId,          // contracts can belong to a vendor, not one payment
  kind: "bank-transfer" | "receipt" | "contract" | "other",
  cloudinary: {
    publicId: "mangalamate/w/665f…/a/9f2c…",   // never store or log a delivery URL
    resourceType: "image",      // PDFs are "image" in Cloudinary too
    type: "authenticated",
    format: "jpg" | "png" | "webp" | "heic" | "pdf",
    version: 1798000000,
    pages?: 2                   // PDFs
  },
  contentType: "image/jpeg" | "image/png" | "image/webp" | "image/heic" | "application/pdf",
  sizeBytes: 412331,
  width?: 1600, height?: 2133,
  originalName: "IMG_2041.jpg",
  uploadedBy: "userId",
  deletedAt?: Date
}
```
Indexes: `{ weddingId: 1, createdAt: -1 }`; `{ paymentId: 1 }`; `{ weddingId: 1, kind: 1 }`.

Path rule: `public_id = mangalamate/w/<weddingId>/a/<random>`. The **server** chooses the `public_id` and signs it, so a member of one wedding can never upload into another wedding's folder. When Cloudinary returns, the server verifies the response signature and that the `public_id` matches what it signed before saving the row. Index: `{ "cloudinary.publicId": 1 }` unique.

### 3.9 `venueQuotes` (removed, D15)

The venue calculator was dropped, so there is no quotes collection. Each event keeps `venue { name, city }` and `guestCount`.

### 3.10 `gifts` (V1)

```ts
{ _id, weddingId, eventId?, fromName: "Aunty Malini", side: "bride" | "groom", amountCents?, item?, thankYouSent: false, note? }
```

### 3.11 `checklistItems` (V1)

```ts
{ _id, weddingId, title, dueBy?: Date, monthsBefore?: 6, done: false, doneAt?, categoryId?, templateKey? }
```

### 3.12 `activity`

A simple feed ("Kasun marked Rs. 150,000 to Shiran Photography as paid"). It builds trust between the families.

```ts
{ _id, weddingId, actorUserId, verb: "payment.paid" | "payment.created" | "attachment.added" | …, subject: { type, id, label }, amountCents?, createdAt }
```
Index: `{ weddingId: 1, createdAt: -1 }`. TTL: keep 2 years.

### 3.13 `emailLog`

One row per email we decide to send. It is what makes reminders **idempotent** (see [04-email-reminders.md](04-email-reminders.md)).

```ts
{
  _id,
  idempotencyKey: "daily/<weddingId>/<userId>/2026-12-23",   // or "invite/<inviteId>", "reset/<hash>"
  weddingId, userId, to: "…",
  type: "daily" | "invite" | "password-reset",
  refId?: ObjectId,
  items?: ["pay/<paymentId>/m7", "proof/<paymentId>", "over/<categoryId>/2026-12", "m100/<weddingId>"],
  status: "queued" | "sent" | "failed" | "skipped",
  messageId?: string, error?: string,   // SMTP Message-ID from Gmail; errors have addresses removed
  createdAt, sentAt?
}
```
`items` lists what a daily email contained, so one-off notes (receipt nudges, over-plan alerts, milestones) are never repeated; rows that `failed` don't count, so their items come back the next day. Indexes: `{ idempotencyKey: 1 }` **unique** (the database itself blocks duplicates); `{ userId: 1, createdAt: -1 }`; `{ userId: 1, items: 1 }`; TTL 180 days.

---

## 4. Common queries

```ts
// Category cards: planned vs spent vs still to pay
Payment.aggregate([
  { $match: { weddingId, deletedAt: null } },
  { $group: {
      _id: "$categoryId",
      paidCents:    { $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$amountCents", 0] } },
      plannedCents: { $sum: { $cond: [{ $eq: ["$status", "planned"] }, "$amountCents", 0] } },
  } },
]);

// Who's paying: totals per family (handles shared splits)
// → unwind split when present, otherwise use payerKey. See lib/data/payers.ts.

// Up next (home): next 5 planned payments
Payment.find({ weddingId, status: "planned", deletedAt: null }).sort({ dueDate: 1 }).limit(5);

// Missing proof
Payment.find({ weddingId, status: "paid", attachmentCount: 0, deletedAt: null }).sort({ paidAt: -1 });
```

"Late" = `status: "planned"` and `dueDate` before today in `Asia/Colombo`. Calculated at read time.

---

## 5. Example Mongoose model

```ts
// lib/models/payment.ts
import { Schema, model, models, type InferSchemaType, Types } from "mongoose";

const SplitSchema = new Schema({ payerKey: String, cents: Number }, { _id: false });

const PaymentSchema = new Schema(
  {
    weddingId:  { type: Types.ObjectId, ref: "Wedding", required: true, index: true },
    categoryId: { type: Types.ObjectId, ref: "Category", required: true },
    vendorId:   { type: Types.ObjectId, ref: "Vendor" },
    eventId:    { type: Types.ObjectId, ref: "Event" },
    label:      { type: String, required: true, maxlength: 80 },
    amountCents:{ type: Number, required: true, min: 1, validate: Number.isInteger },
    status:     { type: String, enum: ["planned", "paid"], required: true },
    dueDate:    Date,
    paidAt:     Date,
    payerKey:   { type: String, required: true },
    split:      { type: [SplitSchema], default: undefined },
    method:     { type: String, enum: ["bank-transfer", "cash", "card", "cheque", "online"] },
    reference:  { type: String, maxlength: 60 },
    attachmentCount: { type: Number, default: 0 },
    snoozedUntil: Date,
    note:       { type: String, maxlength: 500 },
    createdBy:  { type: String, required: true },
    paidMarkedBy: String,
    deletedAt:  { type: Date, default: null },
  },
  { timestamps: true }
);

PaymentSchema.index({ weddingId: 1, status: 1, dueDate: 1 });
PaymentSchema.index({ weddingId: 1, categoryId: 1 });
PaymentSchema.index({ weddingId: 1, vendorId: 1, dueDate: 1 });
PaymentSchema.index({ status: 1, dueDate: 1 });
PaymentSchema.index({ weddingId: 1, status: 1, attachmentCount: 1 });

export type PaymentDoc = InferSchemaType<typeof PaymentSchema>;
export const Payment = models.Payment ?? model("Payment", PaymentSchema);
```

`models.Payment ??` avoids "Cannot overwrite model" errors during hot reload.

---

## 6. Connection (`lib/db.ts`)

- Cache the Mongoose connection on `globalThis` so hot reload and serverless functions reuse one connection.
- Better Auth's adapter needs a native `Db`. It gets its own small cached `MongoClient` (`lib/mongo-client.ts`, pool of 5), created at import time so the auth config can be built synchronously. Both use MongoDB driver 7 (see 06-dev-workflow §2).
- Set `maxPoolSize: 10` (serverless functions open many short connections).
- Never import `lib/db.ts` in a Client Component. Add `import "server-only"` at the top of every file in `lib/data`, `lib/actions` and `lib/models`.

---

## 7. Seed & demo data

`pnpm seed` creates the demo wedding used in the design (Nimali & Kasun, 14 May 2027, Rs. 5,000,000, the made-up vendors, 9 attachments using placeholder images). It is used for local development, Playwright tests and screenshots. **Never run it against production**: the script refuses when `MONGODB_URI` points at the production cluster.

---

## 8. Backups & privacy

- Atlas: daily snapshots kept for 7 days (M10+), or a weekly `mongodump` to private storage while on the free M0 tier.
- **"Delete my wedding"** (Settings) removes every document with that `weddingId` plus every Cloudinary asset under `mangalamate/w/<weddingId>/` (Admin API `delete_resources_by_prefix` with `type: "authenticated"`), then emails the owner a confirmation.
- **Export** gives the couple all their data as CSV/PDF plus a ZIP of their receipts, so they own their records.
- Store no bank account numbers or card numbers. A free-text `reference` field is enough.
