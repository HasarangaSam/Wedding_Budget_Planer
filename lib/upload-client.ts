// Browser-side upload of one receipt / proof file. Imported by Client Components only.
import { finishUpload, startUpload } from "@/lib/actions/files";
import { ALLOWED_TYPES, checkUpload, guessKind, type FileKind } from "@/lib/files";

export type Uploaded = { id: string; kind: string; name: string };

const EXT_TYPES: Record<string, string> = { heic: "image/heic", heif: "image/heif", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Some phones give HEIC photos an empty type: fall back to the file extension. */
export function contentTypeOf(file: File): string {
  if (file.type && ALLOWED_TYPES[file.type]) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TYPES[ext] ?? file.type;
}

/** Shrink big JPEG/PNG/WebP photos to ≤1600px (~400 KB). This also drops location data (EXIF). */
async function shrink(file: File, type: string): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(type) || file.size < 400 * 1024) return file;
  try {
    const { default: imageCompression } = await import("browser-image-compression");
    return await imageCompression(file, { maxWidthOrHeight: 1600, maxSizeMB: 0.4, useWebWorker: true, initialQuality: 0.8 });
  } catch {
    return file; // the original still works
  }
}

export async function uploadProof(
  weddingId: string,
  file: File,
  opts: { kind?: FileKind; paymentId?: string; vendorId?: string } = {},
): Promise<{ ok: true; file: Uploaded } | { ok: false; error: string }> {
  const type = contentTypeOf(file);
  const early = checkUpload({ contentType: type, size: file.size });
  if (early) return { ok: false, error: early };
  const blob = await shrink(file, type);

  const signed = await startUpload(weddingId, { contentType: type, size: blob.size });
  if (!signed.ok) return signed;
  const form = new FormData();
  for (const [k, v] of Object.entries(signed.data.fields)) form.append(k, v);
  form.append("file", blob, file.name);

  let body: Record<string, unknown>;
  try {
    const res = await fetch(signed.data.uploadUrl, { method: "POST", body: form });
    body = await res.json();
    if (!res.ok) {
      const msg = (body.error as { message?: string } | undefined)?.message ?? "";
      return { ok: false, error: /format/i.test(msg) ? "That file type isn't allowed." : "The upload didn't work. Please try again." };
    }
  } catch {
    return { ok: false, error: "No connection. Please try again." };
  }

  const done = await finishUpload(weddingId, {
    upload: {
      public_id: body.public_id,
      version: body.version,
      signature: body.signature,
      format: body.format,
      bytes: body.bytes,
      type: body.type,
      width: body.width,
      height: body.height,
      pages: body.pages,
    },
    kind: opts.kind ?? guessKind(file.name, type),
    originalName: file.name,
    paymentId: opts.paymentId,
    vendorId: opts.vendorId,
  });
  return done.ok ? { ok: true, file: done.data } : done;
}
