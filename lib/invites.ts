/** Invite links. Only a hash of the token is stored, so a database leak can't be used to join. Pure, unit tested. */
import { createHash, randomBytes } from "node:crypto";

export const INVITE_DAYS = 7;
export const MAX_PENDING_INVITES = 10;

export const newInviteToken = () => randomBytes(32).toString("base64url");
export const hashInviteToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const looksLikeInviteToken = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);

export type InviteState = "ok" | "expired" | "used" | "revoked";

/** Whether an invite can still be accepted. */
export function inviteState(i: { expiresAt: Date; acceptedAt?: Date | null; revokedAt?: Date | null }, now = new Date()): InviteState {
  if (i.revokedAt) return "revoked";
  if (i.acceptedAt) return "used";
  if (i.expiresAt.getTime() <= now.getTime()) return "expired";
  return "ok";
}

/** Emails compare without case or spaces. */
export const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
