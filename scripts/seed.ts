/**
 * Demo wedding from the design: Nimali & Kasun, 14 May 2027, Rs. 5,000,000, Rs. 1,780,000 paid.
 *
 *   pnpm seed                      → creates the demo wedding (no members)
 *   pnpm seed --email you@x.com    → also makes that signed-in user an owner
 *                                    (sign in once first so Better Auth has created the user)
 *
 * Refuses to run unless MONGODB_URI points at localhost, or ALLOW_SEED=true is set.
 */
import mongoose from "mongoose";
import { MongoClient } from "mongodb";
import { buildCategories } from "../lib/budget-templates";
import { Wedding, Member, WeddingEvent, Category, Vendor, Payment } from "../lib/models";

try {
  process.loadEnvFile(".env.local");
} catch {
  /* fall back to the real environment */
}

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");
const isLocal = /mongodb(\+srv)?:\/\/([^@]+@)?(localhost|127\.0\.0\.1)/.test(uri);
if (!isLocal && process.env.ALLOW_SEED !== "true") {
  console.error("Refusing to seed: MONGODB_URI is not localhost. Set ALLOW_SEED=true for a non-production database.");
  process.exit(1);
}

const emailArg = process.argv.indexOf("--email");
const ownerEmail = emailArg > -1 ? process.argv[emailArg + 1]?.toLowerCase() : undefined;

const rs = (rupees: number) => Math.round(rupees * 100); // rupees → cents
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)); // local calendar date

async function main() {
  await mongoose.connect(uri!);
  await Promise.all([
    Wedding.syncIndexes(),
    Member.syncIndexes(),
    WeddingEvent.syncIndexes(),
    Category.syncIndexes(),
    Vendor.syncIndexes(),
    Payment.syncIndexes(),
  ]);

  // Replace any earlier demo wedding.
  const old = await Wedding.find({ createdBy: "seed" }).select("_id").lean();
  const oldIds = old.map((w) => w._id);
  if (oldIds.length) {
    const filter = { weddingId: { $in: oldIds } };
    await Promise.all([
      Member.deleteMany(filter),
      WeddingEvent.deleteMany(filter),
      Category.deleteMany(filter),
      Vendor.deleteMany(filter),
      Payment.deleteMany(filter),
    ]);
    await Wedding.deleteMany({ _id: { $in: oldIds } });
  }

  const wedding = await Wedding.create({
    coupleNames: { partnerA: "Nimali", partnerB: "Kasun" },
    style: "sinhala-buddhist",
    weddingDate: day(2027, 5, 14),
    poruwaTime: "10:42",
    totalBudgetCents: rs(5_000_000),
    guestEstimate: 320,
    payers: [
      { key: "bride", label: "Bride's family", color: "kandyan-red" },
      { key: "groom", label: "Groom's family", color: "antique-gold" },
      { key: "couple", label: "The couple", color: "betel-green" },
    ],
    createdBy: "seed",
  });
  const weddingId = wedding._id;

  await WeddingEvent.insertMany([
    { weddingId, kind: "engagement", title: "Engagement", date: day(2027, 1, 23), sortOrder: 0 },
    { weddingId, kind: "wedding", title: "Wedding day (Poruwa)", date: day(2027, 5, 14), startTime: "10:42", venue: { name: "Lotus Grand Hotel", city: "Colombo" }, guestCount: 320, sortOrder: 1 },
    { weddingId, kind: "homecoming", title: "Homecoming", date: day(2027, 5, 16), startTime: "18:30", venue: { name: "Queen's Hotel", city: "Kandy" }, guestCount: 180, sortOrder: 2 },
  ]);

  const cats = await Category.insertMany(buildCategories("sinhala-buddhist", rs(5_000_000)).map((c) => ({ ...c, weddingId })));
  const cat = (key: string) => cats.find((c) => c.key === key)!._id;

  const vendor = async (key: string, name: string, contract: number, packageName?: string) =>
    (await Vendor.create({ weddingId, categoryId: cat(key), name, contractCents: rs(contract), packageName }))._id;

  const lotus = await vendor("venue", "Lotus Grand Hotel", 2_000_000, "Menu B, 320 guests");
  const shiran = await vendor("photo", "Shiran Photography", 500_000, "Gold package");
  const rose = await vendor("decor", "Rose Petal Décor", 350_000, "Poruwa + hall");
  const sakura = await vendor("bride", "Sakura Bridal Dressing", 350_000);
  const nilame = await vendor("groom", "Nilame Costumes", 150_000);
  const golden = await vendor("jewellery", "Golden Jewellers", 300_000);
  const hewisi = await vendor("music", "Hewisi Drummers & Band", 125_000);
  const print = await vendor("invitations", "Lanka Print House", 85_000);
  const kavili = await vendor("cake", "Sweet Kavili", 120_000);

  type P = { key: string; vendorId?: mongoose.Types.ObjectId; label: string; amount: number; payer: string; paid?: Date; due?: Date };
  const p = (x: P) => ({
    weddingId,
    categoryId: cat(x.key),
    vendorId: x.vendorId,
    label: x.label,
    amountCents: rs(x.amount),
    status: x.paid ? "paid" : "planned",
    paidAt: x.paid,
    dueDate: x.due,
    payerKey: x.payer,
    method: x.paid ? "bank-transfer" : undefined,
    createdBy: "seed",
  });

  await Payment.insertMany([
    // Paid: Rs. 1,780,000 in total
    p({ key: "venue", vendorId: lotus, label: "Advance", amount: 500_000, payer: "bride", paid: day(2026, 10, 2) }),
    p({ key: "photo", vendorId: shiran, label: "Advance", amount: 150_000, payer: "groom", paid: day(2026, 9, 10) }),
    p({ key: "photo", vendorId: shiran, label: "Pre-shoot", amount: 100_000, payer: "groom", paid: day(2026, 11, 20) }),
    p({ key: "decor", vendorId: rose, label: "Poruwa décor advance", amount: 100_000, payer: "bride", paid: day(2026, 11, 18) }),
    p({ key: "bride", vendorId: sakura, label: "Advance", amount: 200_000, payer: "bride", paid: day(2026, 11, 5) }),
    p({ key: "groom", vendorId: nilame, label: "Kandyan costume", amount: 150_000, payer: "groom", paid: day(2026, 12, 1) }),
    p({ key: "jewellery", vendorId: golden, label: "Rings & necklace", amount: 300_000, payer: "bride", paid: day(2026, 8, 15) }),
    p({ key: "music", vendorId: hewisi, label: "Advance", amount: 50_000, payer: "couple", paid: day(2026, 10, 25) }),
    p({ key: "invitations", vendorId: print, label: "Invitations", amount: 85_000, payer: "couple", paid: day(2026, 12, 12) }),
    p({ key: "cake", vendorId: kavili, label: "Advance", amount: 40_000, payer: "couple", paid: day(2026, 12, 8) }),
    p({ key: "liquor", label: "Liquor deposit", amount: 80_000, payer: "groom", paid: day(2026, 12, 15) }),
    p({ key: "rituals", label: "Astrologer (nekath)", amount: 25_000, payer: "bride", paid: day(2026, 7, 1) }),
    // Still to pay
    p({ key: "decor", vendorId: rose, label: "2nd payment", amount: 150_000, payer: "bride", due: day(2026, 12, 20) }), // late
    p({ key: "photo", vendorId: shiran, label: "2nd payment", amount: 150_000, payer: "groom", due: day(2026, 12, 28) }),
    p({ key: "venue", vendorId: lotus, label: "2nd payment", amount: 750_000, payer: "bride", due: day(2027, 3, 15) }),
    p({ key: "bride", vendorId: sakura, label: "Balance", amount: 150_000, payer: "bride", due: day(2027, 5, 1) }),
    p({ key: "venue", vendorId: lotus, label: "Balance", amount: 750_000, payer: "bride", due: day(2027, 5, 7) }),
    p({ key: "photo", vendorId: shiran, label: "Balance", amount: 100_000, payer: "groom", due: day(2027, 5, 10) }),
    p({ key: "decor", vendorId: rose, label: "Balance", amount: 100_000, payer: "bride", due: day(2027, 5, 10) }),
    p({ key: "cake", vendorId: kavili, label: "Balance", amount: 80_000, payer: "couple", due: day(2027, 5, 10) }),
    p({ key: "music", vendorId: hewisi, label: "Balance", amount: 75_000, payer: "couple", due: day(2027, 5, 14) }),
  ]);

  let ownerNote = "No owner added. Run again with --email after signing in once.";
  if (ownerEmail) {
    const client = new MongoClient(uri!);
    const user = await client.db().collection("user").findOne({ email: ownerEmail });
    await client.close();
    if (user) {
      await Member.create({ weddingId, userId: String(user._id), role: "owner", displayName: "Nimali", side: "bride" });
      ownerNote = `${ownerEmail} is now an owner.`;
    } else {
      ownerNote = `No user with ${ownerEmail} yet. Sign in once at /sign-in, then run the seed again.`;
    }
  }

  console.log(`Seeded demo wedding ${weddingId}. Open /w/${weddingId}. ${ownerNote}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
