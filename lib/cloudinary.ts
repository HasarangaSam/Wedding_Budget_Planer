import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { ALLOWED_FORMATS, weddingFolder } from "@/lib/files";

const ready = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const uploadsReady = () => ready;

/**
 * Sign one direct upload. The server picks the public_id, so a member can only upload into their own
 * wedding's folder. Every parameter the browser sends (apart from file, api_key, signature) is in here.
 */
export function signUpload(weddingId: string) {
  const params = {
    timestamp: Math.round(Date.now() / 1000),
    public_id: `${weddingFolder(weddingId)}${crypto.randomUUID()}`,
    type: "authenticated",
    allowed_formats: ALLOWED_FORMATS.join(","),
    tags: `wedding_${weddingId}`,
  };
  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return {
    params,
    signature,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
  };
}

/** True when Cloudinary really sent this upload response (signed with our secret). */
// In the SDK (lib/utils) but missing from its type definitions.
const sdkUtils = cloudinary.utils as unknown as {
  verify_api_response_signature: (publicId: string, version: number, signature: string) => boolean;
};
export const verifyUpload = (publicId: string, version: number, signature: string) =>
  sdkUtils.verify_api_response_signature(publicId, version, signature);

type Stored = { publicId: string; version: number; format: string };

/** Signed delivery URL for a size. PDFs show page 1 as an image. Never store or log this. */
export function fileUrl(a: Stored, size: "thumb" | "full") {
  return cloudinary.url(a.publicId, {
    resource_type: "image",
    type: "authenticated",
    sign_url: true,
    version: a.version,
    format: a.format === "pdf" || a.format === "heic" ? "jpg" : undefined,
    transformation:
      size === "thumb"
        ? [{ width: 300, height: 400, crop: "fill", page: 1 }, { quality: "auto" }]
        : [{ width: 1600, crop: "limit", page: 1 }, { quality: "auto" }],
  });
}

/** Download of the original; the link stops working after an hour. */
export const downloadUrl = (a: Stored) =>
  cloudinary.utils.private_download_url(a.publicId, a.format, {
    type: "authenticated",
    attachment: true,
    expires_at: Math.round(Date.now() / 1000) + 3600,
  });

export async function destroyFile(publicId: string) {
  await cloudinary.uploader.destroy(publicId, { type: "authenticated", resource_type: "image", invalidate: true });
}

/** Remove every receipt file of one wedding (and any half-finished uploads) from Cloudinary. */
export async function destroyWeddingFiles(weddingId: string) {
  const prefix = weddingFolder(weddingId);
  // Up to 1000 per call; loop while Cloudinary says there's more.
  for (let i = 0; i < 20; i++) {
    const res = (await cloudinary.api.delete_resources_by_prefix(prefix, { type: "authenticated", resource_type: "image", invalidate: true })) as { partial?: boolean };
    if (!res.partial) return;
  }
}
