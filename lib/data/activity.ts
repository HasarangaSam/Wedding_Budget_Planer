import "server-only";
import { connectDb } from "@/lib/db";
import type { ActivityRow } from "@/lib/activity-text";
import { Activity, Member } from "@/lib/models";

/** The latest few things anyone in the wedding did, with display names. */
export async function getRecentActivity(weddingId: string, limit = 6): Promise<(ActivityRow & { id: string; at: Date })[]> {
  await connectDb();
  const [rows, members] = await Promise.all([
    Activity.find({ weddingId }).sort({ createdAt: -1 }).limit(limit).lean(),
    Member.find({ weddingId }).select("userId displayName").lean(),
  ]);
  const who = new Map(members.map((m) => [m.userId, m.displayName]));
  return rows.map((r) => ({
    id: r._id.toString(),
    at: r.createdAt,
    verb: r.verb,
    actor: who.get(r.actorUserId) ?? "Someone",
    subject: { type: r.subject?.type ?? "", id: r.subject?.id?.toString() ?? "", label: r.subject?.label ?? "" },
    amountCents: r.amountCents ?? undefined,
  }));
}
