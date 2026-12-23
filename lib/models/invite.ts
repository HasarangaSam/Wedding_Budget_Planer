import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const InviteSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ["editor", "viewer"], required: true },
    side: { type: String, enum: ["bride", "groom", "couple", "planner"] },
    tokenHash: { type: String, required: true },
    invitedBy: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: Date,
    revokedAt: Date,
  },
  { timestamps: true },
);

InviteSchema.index({ tokenHash: 1 }, { unique: true });
InviteSchema.index({ weddingId: 1, email: 1 });

export type InviteDoc = InferSchemaType<typeof InviteSchema>;
export const Invite: Model<InviteDoc> = (models.Invite as Model<InviteDoc>) ?? model("Invite", InviteSchema);
