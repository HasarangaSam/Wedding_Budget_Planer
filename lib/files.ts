/** Receipts & proof: rules shared by the browser and the server (no secrets here). */

export const FILE_KINDS = ["bank-transfer", "receipt", "contract", "other"] as const;
export type FileKind = (typeof FILE_KINDS)[number];

export const KIND_LABEL: Record<FileKind, string> = {
  "bank-transfer": "Bank transfer",
  receipt: "Receipt",
  contract: "Contract",
  other: "Other",
};

/** Content type → Cloudinary format we accept. */
export const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heic",
  "application/pdf": "pdf",
};
export const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "heic", "pdf"];
export const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_PER_PAYMENT = 5;

/** Friendly problem with a file before we upload it, or null. */
export function checkUpload(file: { contentType: string; size: number }): string | null {
  if (!ALLOWED_TYPES[file.contentType]) return "Use a photo (JPG, PNG, WebP, HEIC) or a PDF.";
  if (file.size <= 0) return "That file is empty.";
  if (file.size > MAX_BYTES) return "That file is over 10 MB. Try a screenshot or a smaller photo.";
  return null;
}

/** The only folder a wedding may upload into. The server picks the random part. */
export const weddingFolder = (weddingId: string) => `mangalamate/w/${weddingId}/a/`;

export function ownsPublicId(weddingId: string, publicId: string): boolean {
  return new RegExp(`^mangalamate/w/${weddingId}/a/[0-9a-f-]{36}$`).test(publicId);
}

/** Guess the kind from a file name ("Screenshot…" → bank transfer, PDF → contract). The user can change it. */
export function guessKind(name: string, contentType: string): FileKind {
  if (contentType === "application/pdf") return "contract";
  if (/screenshot|screen shot|transfer|slip|bank|payment/i.test(name)) return "bank-transfer";
  return "receipt";
}
