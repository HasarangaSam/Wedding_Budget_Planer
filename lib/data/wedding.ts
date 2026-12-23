import "server-only";
import { cache } from "react";
import { connectDb } from "@/lib/db";
import { Wedding, Member } from "@/lib/models";

/** Wedding header details. Call only after requireMember(). */
export const getWedding = cache(async (weddingId: string) => {
  await connectDb();
  return Wedding.findById(weddingId).lean();
});

/** The weddings a user belongs to, newest first. */
export async function getMyWeddings(userId: string) {
  await connectDb();
  return Member.find({ userId }).sort({ createdAt: -1 }).select("weddingId role").lean();
}
