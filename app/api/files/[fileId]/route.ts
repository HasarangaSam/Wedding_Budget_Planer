import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { downloadUrl, fileUrl } from "@/lib/cloudinary";
import { Attachment, Member } from "@/lib/models";
import { getSession } from "@/lib/session";

/**
 * <img src="/api/files/<id>?v=thumb|full"> and download links.
 * Checks the viewer is a member of the file's wedding, then redirects to a signed Cloudinary URL.
 * The signed URL is never stored, logged or emailed.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/files/[fileId]">) {
  const { fileId } = await ctx.params;
  const session = await getSession();
  if (!session) return new Response("Please sign in.", { status: 401 });
  if (!isValidObjectId(fileId)) return notFound();
  await connectDb();
  const file = await Attachment.findOne({ _id: fileId, deletedAt: null }).select("weddingId cloudinary").lean();
  if (!file?.cloudinary) return notFound();
  const member = await Member.exists({ weddingId: file.weddingId, userId: session.user.id });
  if (!member) return notFound(); // same answer as "no such file"

  const v = new URL(request.url).searchParams.get("v");
  const stored = { publicId: file.cloudinary.publicId, version: file.cloudinary.version, format: file.cloudinary.format };
  const target = v === "download" ? downloadUrl(stored) : fileUrl(stored, v === "full" ? "full" : "thumb");
  return new Response(null, {
    status: 302,
    headers: { Location: target, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
