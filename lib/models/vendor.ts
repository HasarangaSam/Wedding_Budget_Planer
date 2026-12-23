import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const VendorSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    name: { type: String, required: true, maxlength: 80 },
    contact: { person: String, phone: String, email: String, whatsapp: String },
    packageName: { type: String, maxlength: 80 },
    contractCents: { type: Number, min: 0, validate: Number.isInteger },
    eventIds: [{ type: Schema.Types.ObjectId, ref: "WeddingEvent" }],
    notes: { type: String, maxlength: 1000 },
    status: { type: String, enum: ["considering", "booked", "done"], default: "booked" },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

VendorSchema.index({ weddingId: 1, categoryId: 1 });

export type VendorDoc = InferSchemaType<typeof VendorSchema>;
export const Vendor: Model<VendorDoc> = (models.Vendor as Model<VendorDoc>) ?? model("Vendor", VendorSchema);
