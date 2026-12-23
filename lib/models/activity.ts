import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const ActivitySchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    actorUserId: { type: String, required: true },
    verb: { type: String, required: true },
    subject: { type: { type: String }, id: Schema.Types.ObjectId, label: String },
    amountCents: Number,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

ActivitySchema.index({ weddingId: 1, createdAt: -1 });
ActivitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 730 }); // keep 2 years

export type ActivityDoc = InferSchemaType<typeof ActivitySchema>;
export const Activity: Model<ActivityDoc> = (models.Activity as Model<ActivityDoc>) ?? model("Activity", ActivitySchema);
