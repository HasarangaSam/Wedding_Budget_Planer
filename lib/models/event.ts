import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const EVENT_KINDS = [
  "engagement", "registration", "preshoot", "mehendi", "wedding", "homecoming", "church", "nikah", "other",
] as const;

const EventSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    kind: { type: String, enum: EVENT_KINDS, required: true },
    title: { type: String, required: true, maxlength: 60 },
    date: { type: Date, required: true },
    startTime: { type: String, maxlength: 5 },
    venue: { name: String, city: String },
    guestCount: { type: Number, min: 0 },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

EventSchema.index({ weddingId: 1, date: 1 });

export type EventDoc = InferSchemaType<typeof EventSchema>;
export const WeddingEvent: Model<EventDoc> = (models.WeddingEvent as Model<EventDoc>) ?? model("WeddingEvent", EventSchema, "events");
