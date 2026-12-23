import "server-only";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Member, type Role } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { hasRole } from "@/lib/roles";

/**
 * The real gate for every wedding read and write.
 * Strangers and too-low roles get a 404, so we never reveal that a wedding exists.
 */
export async function requireMember(weddingId: string, min: Role = "viewer") {
  const user = await requireUser();
  if (!isValidObjectId(weddingId)) notFound();
  await connectDb();
  const member = await Member.findOne({ weddingId, userId: user.id }).lean();
  if (!member || !hasRole(member.role, min)) notFound();
  return { user, member };
}
