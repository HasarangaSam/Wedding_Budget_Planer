import "server-only";
import { ObjectId } from "mongodb";
import { connectDb } from "@/lib/db";
import { inviteState } from "@/lib/invites";
import { Invite, Member } from "@/lib/models";
import type { Role } from "@/lib/models/member";
import { authDb } from "@/lib/mongo-client";

export type PersonRow = { id: string; name: string; role: Role; side: string | null; isMe: boolean; email: string | null };
export type InviteRow = { id: string; email: string; role: "editor" | "viewer"; expiresAt: Date };

/** People in a wedding and (for the owner) pending invites. Emails are shown to the owner only. */
export async function getSharing(weddingId: string, me: string, isOwner: boolean) {
  await connectDb();
  const members = await Member.find({ weddingId }).sort({ createdAt: 1 }).lean();
  const ids = members.map((m) => m.userId).filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  const users = isOwner
    ? await authDb().collection("user").find({ _id: { $in: ids } }).project<{ _id: ObjectId; email: string }>({ email: 1 }).toArray()
    : [];
  const emailOf = new Map(users.map((u) => [String(u._id), u.email]));
  const rank: Record<Role, number> = { owner: 0, editor: 1, viewer: 2 };
  const people: PersonRow[] = members
    .map((m) => ({ id: String(m._id), name: m.displayName, role: m.role, side: m.side ?? null, isMe: m.userId === me, email: emailOf.get(m.userId) ?? null }))
    .sort((a, b) => rank[a.role] - rank[b.role]);

  const invites: InviteRow[] = isOwner
    ? (await Invite.find({ weddingId, acceptedAt: null, revokedAt: null }).sort({ createdAt: -1 }).lean())
        .filter((i) => inviteState(i) === "ok")
        .map((i) => ({ id: String(i._id), email: i.email, role: i.role as "editor" | "viewer", expiresAt: i.expiresAt }))
    : [];

  const mine = members.find((m) => m.userId === me);
  const r = mine?.reminders;
  const prefs = {
    allOff: Boolean(mine?.unsubscribedAllAt),
    payments: r?.payments !== false,
    digest: r?.digest !== false,
    budgetAlerts: r?.budgetAlerts !== false,
    milestones: r?.milestones !== false,
    missingProof: r?.missingProof !== false,
  };
  return { people, invites, prefs };
}
