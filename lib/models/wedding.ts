import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const WEDDING_STYLES = ["sinhala-buddhist", "tamil-hindu", "muslim", "christian", "mixed", "custom"] as const;

const PayerSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true, maxlength: 40 },
    color: { type: String, default: "kandyan-red" },
  },
  { _id: false },
);

const CoupleSchema = new Schema(
  {
    partnerA: { type: String, required: true, maxlength: 40 },
    partnerB: { type: String, required: true, maxlength: 40 },
  },
  { _id: false },
);

const WeddingSchema = new Schema(
  {
    coupleNames: { type: CoupleSchema, required: true },
    style: { type: String, enum: WEDDING_STYLES, default: "sinhala-buddhist" },
    weddingDate: { type: Date, required: true },
    poruwaTime: { type: String, maxlength: 5 },
    timeZone: { type: String, default: "Asia/Colombo" },
    currency: { type: String, default: "LKR" },
    totalBudgetCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    guestEstimate: { type: Number, min: 0 },
    payers: { type: [PayerSchema], default: [] },
    taxDefaults: {
      serviceChargePct: { type: Number, default: 10 },
      taxPct: { type: Number, default: 18 },
    },
    reminderOffsets: { type: [Number], default: [7, 1] },
    createdBy: { type: String, required: true },
    archivedAt: Date,
  },
  { timestamps: true },
);

export type WeddingDoc = InferSchemaType<typeof WeddingSchema>;
export const Wedding: Model<WeddingDoc> = (models.Wedding as Model<WeddingDoc>) ?? model("Wedding", WeddingSchema);
