import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Receipts & proof. The file itself is a Cloudinary "authenticated" asset; never store its URL. */
const AttachmentSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    vendorId: { type: Schema.Types.ObjectId, ref: "Vendor" },
    kind: { type: String, enum: ["bank-transfer", "receipt", "contract", "other"], required: true },
    cloudinary: {
      publicId: { type: String, required: true },
      resourceType: { type: String, default: "image" },
      type: { type: String, default: "authenticated" },
      format: { type: String, required: true },
      version: { type: Number, required: true },
      pages: Number,
    },
    contentType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    width: Number,
    height: Number,
    originalName: { type: String, maxlength: 200 },
    uploadedBy: { type: String, required: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

AttachmentSchema.index({ weddingId: 1, createdAt: -1 });
AttachmentSchema.index({ paymentId: 1 });
AttachmentSchema.index({ weddingId: 1, kind: 1 });
AttachmentSchema.index({ "cloudinary.publicId": 1 }, { unique: true });

export type AttachmentDoc = InferSchemaType<typeof AttachmentSchema>;
export const Attachment: Model<AttachmentDoc> =
  (models.Attachment as Model<AttachmentDoc>) ?? model("Attachment", AttachmentSchema);
