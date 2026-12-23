import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { localDate } from "@/lib/dates";
import { CSV_HEADER, exportFileName, paymentRows, toCsv } from "@/lib/export";
import { Category, Member, Payment, Vendor, Wedding, WeddingEvent } from "@/lib/models";
import { getSession } from "@/lib/session";

/** Every expense of a wedding as a CSV spreadsheet. Owner only (others get the same 404 as "no such wedding"). */
export async function GET(_request: Request, ctx: RouteContext<"/api/export/[weddingId]">) {
  const { weddingId } = await ctx.params;
  const session = await getSession();
  if (!session) return new Response("Please sign in.", { status: 401 });
  if (!isValidObjectId(weddingId)) return new Response("Not found", { status: 404 });
  await connectDb();
  const member = await Member.findOne({ weddingId, userId: session.user.id }).select("role").lean();
  if (member?.role !== "owner") return new Response("Not found", { status: 404 });

  const [wedding, payments, categories, vendors, events] = await Promise.all([
    Wedding.findById(weddingId).select("coupleNames payers").lean(),
    Payment.find({ weddingId, deletedAt: null }).lean(),
    Category.find({ weddingId }).select("name").lean(),
    Vendor.find({ weddingId }).select("name").lean(),
    WeddingEvent.find({ weddingId }).select("title").lean(),
  ]);
  if (!wedding) return new Response("Not found", { status: 404 });

  const rows = paymentRows(
    payments.map((p) => ({ ...p, categoryId: String(p.categoryId), vendorId: p.vendorId ? String(p.vendorId) : null, eventId: p.eventId ? String(p.eventId) : null })),
    {
      categories: new Map(categories.map((c) => [String(c._id), c.name])),
      vendors: new Map(vendors.map((v) => [String(v._id), v.name])),
      events: new Map(events.map((e) => [String(e._id), e.title])),
      payers: new Map(wedding.payers.map((p) => [p.key, p.label])),
    },
  );
  const name = exportFileName(wedding.coupleNames.partnerA, wedding.coupleNames.partnerB, localDate());
  return new Response(toCsv([CSV_HEADER, ...rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
