import "server-only";
import { cache } from "react";
import { connectDb } from "@/lib/db";
import { getBudgetData } from "@/lib/data/budget";
import type { FileKind } from "@/lib/files";
import { Attachment, Member } from "@/lib/models";

export type ReceiptFile = {
  id: string;
  kind: FileKind;
  name: string;
  isPdf: boolean;
  uploadedAt: Date;
  uploadedBy: string;
  paymentId: string | null;
  vendorId: string | null;
};

/** Everything the Receipts page needs. Never includes Cloudinary ids or URLs: images go through /api/files. */
export const getReceipts = cache(async (weddingId: string) => {
  const data = await getBudgetData(weddingId);
  if (!data) return null;
  await connectDb();
  const [files, members] = await Promise.all([
    Attachment.find({ weddingId, deletedAt: null })
      .sort({ createdAt: -1 })
      .select("kind originalName contentType createdAt uploadedBy paymentId vendorId")
      .lean(),
    Member.find({ weddingId }).select("userId displayName").lean(),
  ]);
  const who = new Map(members.map((m) => [m.userId, m.displayName]));
  return {
    data,
    files: files.map(
      (f): ReceiptFile => ({
        id: f._id.toString(),
        kind: f.kind as FileKind,
        name: f.originalName ?? "file",
        isPdf: f.contentType === "application/pdf",
        uploadedAt: f.createdAt,
        uploadedBy: who.get(f.uploadedBy) ?? "Someone",
        paymentId: f.paymentId?.toString() ?? null,
        vendorId: f.vendorId?.toString() ?? null,
      }),
    ),
  };
});
