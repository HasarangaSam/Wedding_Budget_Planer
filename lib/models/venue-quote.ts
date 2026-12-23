import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const VenueQuoteSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    eventId: { type: Schema.Types.ObjectId, ref: "WeddingEvent" },
    hotelName: { type: String, required: true, maxlength: 80 },
    menuName: { type: String, maxlength: 60 },
    platePriceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    guests: { type: Number, required: true, min: 1 },
    pricing: { type: String, enum: ["plus-plus", "nett"], default: "plus-plus" },
    serviceChargePct: { type: Number, default: 10 },
    taxPct: { type: Number, default: 18 },
    extras: { type: [{ label: String, cents: Number }], default: [] },
    chosen: { type: Boolean, default: false },
  },
  { timestamps: true },
);

VenueQuoteSchema.index({ weddingId: 1 });

export type VenueQuoteDoc = InferSchemaType<typeof VenueQuoteSchema>;
export const VenueQuote: Model<VenueQuoteDoc> =
  (models.VenueQuote as Model<VenueQuoteDoc>) ?? model("VenueQuote", VenueQuoteSchema);
