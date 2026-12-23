"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import Invite from "@/emails/Invite";
import { connectDb } from "@/lib/db";
import { appUrl, deliver } from "@/lib/email/deliver";
import { INVITE_DAYS, MAX_PENDING_INVITES, hashInviteToken, inviteState, looksLikeInviteToken, newInviteToken, sameEmail } from "@/lib/invites";
import { Invite as InviteModel, Member, Wedding } from "@/lib/models";
import { authDb } from "@/lib/mongo-client";
import { requireMember } from "@/lib/permissions";
import { getSession } from "@/lib/session";
import { fieldErrors } from "@/lib/validation/auth";
import { inviteSchema, remindersSchema } from "@/lib/validation/sharing";
import type { ActionResult } from "./result";

type Fields = Partial<Record<string, string>>;

/** Owner invites someone by email. The link works for 7 days and only for that email address. */
export async function createInvite(weddingId: string, input: unknown): Promise<ActionResult<{ message: string }, Fields>> {
  const { user } = await requireMember(weddingId, "owner");
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted parts.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  await connectDb();

  const existingUser = await authDb().collection("user").findOne({ email: v.email }, { projection: { _id: 1 } });
  if (existingUser && (await Member.exists({ weddingId, userId: String(existingUser._id) }))) {
    return { ok: false, error: "They're already in this wedding.", fields: { email: "Already in this wedding." } };
  }
  const now = new Date();
  const pending = await InviteModel.countDocuments({ weddingId, acceptedAt: null, revokedAt: null, expiresAt: { $gt: now } });
  if (pending >= MAX_PENDING_INVITES) return { ok: false, error: `Up to ${MAX_PENDING_INVITES} invites can wait at once. Cancel an old one first.` };

  // A new invite to the same email replaces the old link.
  await InviteModel.updateMany({ weddingId, email: v.email, acceptedAt: null, revokedAt: null }, { $set: { revokedAt: now } });
  const token = newInviteToken();
  const invite = await InviteModel.create({
    weddingId,
    email: v.email,
    role: v.role,
    side: v.side,
    tokenHash: hashInviteToken(token),
    invitedBy: user.id,
    expiresAt: new Date(now.getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000),
  });

  const wedding = await Wedding.findById(weddingId).select("coupleNames").lean();
  const names = wedding ? `${wedding.coupleNames.partnerA} & ${wedding.coupleNames.partnerB}` : "the";
  const inviter = (user as { firstName?: string }).firstName || user.name || "Someone";
  const outcome = await deliver({
    key: `invite/${invite._id}`,
    type: "invite",
    to: v.email,
    weddingId,
    userId: user.id,
    refId: String(invite._id),
    subject: `${inviter} invited you to plan ${names}'s wedding budget`,
    email: <Invite appUrl={appUrl()} inviter={inviter} names={names} role={v.role} acceptUrl={`${appUrl()}/invite/${token}`} days={INVITE_DAYS} />,
  });
  revalidatePath(`/w/${weddingId}/settings`);
  if (outcome === "failed") return { ok: false, error: "The invite is saved, but the email didn't go out. Cancel it and try again in a minute." };
  return { ok: true, data: { message: `Invite sent to ${v.email}.` } };
}

export async function revokeInvite(weddingId: string, inviteId: string): Promise<ActionResult> {
  await requireMember(weddingId, "owner");
  if (!isValidObjectId(inviteId)) return { ok: false, error: "We couldn't find that invite." };
  await connectDb();
  await InviteModel.updateOne({ _id: inviteId, weddingId, acceptedAt: null }, { $set: { revokedAt: new Date() } });
  revalidatePath(`/w/${weddingId}/settings`);
  return { ok: true, data: undefined };
}

/** Owner switches someone between "can edit" and "can view". Owners stay owners. */
export async function changeRole(weddingId: string, memberId: string, role: "editor" | "viewer"): Promise<ActionResult> {
  await requireMember(weddingId, "owner");
  if (!isValidObjectId(memberId) || (role !== "editor" && role !== "viewer")) return { ok: false, error: "Something's not right. Please try again." };
  await connectDb();
  const res = await Member.updateOne({ _id: memberId, weddingId, role: { $ne: "owner" } }, { $set: { role } });
  if (!res.matchedCount) return { ok: false, error: "We couldn't change that person." };
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}

/** Owner removes someone. Their past expenses and receipts stay. */
export async function removeMember(weddingId: string, memberId: string): Promise<ActionResult> {
  await requireMember(weddingId, "owner");
  if (!isValidObjectId(memberId)) return { ok: false, error: "We couldn't find that person." };
  await connectDb();
  const res = await Member.deleteOne({ _id: memberId, weddingId, role: { $ne: "owner" } });
  if (!res.deletedCount) return { ok: false, error: "We couldn't remove that person." };
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: undefined };
}

/** Each person's own email switches (viewers too). */
export async function updateMyReminders(weddingId: string, input: unknown): Promise<ActionResult<{ message: string }>> {
  const { user } = await requireMember(weddingId);
  const parsed = remindersSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Something's not right. Please try again." };
  const { allOff, ...prefs } = parsed.data;
  await connectDb();
  await Member.updateOne(
    { weddingId, userId: user.id },
    allOff
      ? { $set: { unsubscribedAllAt: new Date(), reminders: prefs } }
      : { $set: { reminders: prefs }, $unset: { unsubscribedAllAt: 1 } },
  );
  revalidatePath(`/w/${weddingId}/settings`);
  return { ok: true, data: { message: allOff ? "All emails are off." : "Saved. Your emails are set." } };
}

/** Accept an invite (POST, after a tap). Must be signed in with the invited email. */
export async function acceptInvite(token: string): Promise<ActionResult<{ weddingId: string }>> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Please sign in first." };
  if (!looksLikeInviteToken(token)) return { ok: false, error: "This invite link isn't right." };
  await connectDb();
  const invite = await InviteModel.findOne({ tokenHash: hashInviteToken(token) }).lean();
  if (!invite || inviteState(invite) !== "ok") return { ok: false, error: "This invite has expired or was already used. Ask for a new one." };
  if (!sameEmail(invite.email, session.user.email)) return { ok: false, error: `This invite is for ${invite.email}. Sign in with that email to join.` };
  const weddingId = String(invite.weddingId);
  const user = session.user as typeof session.user & { firstName?: string };
  if (!(await Member.exists({ weddingId, userId: user.id }))) {
    await Member.create({
      weddingId,
      userId: user.id,
      role: invite.role,
      displayName: (user.firstName || user.name || invite.email.split("@")[0]).slice(0, 40),
      side: invite.side ?? undefined,
    });
  }
  await InviteModel.updateOne({ _id: invite._id }, { $set: { acceptedAt: new Date() } });
  revalidatePath(`/w/${weddingId}`, "layout");
  return { ok: true, data: { weddingId } };
}
