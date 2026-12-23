import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const ROLES = ["owner", "editor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

const MemberSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    userId: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true },
    displayName: { type: String, required: true, maxlength: 40 },
    side: { type: String, enum: ["bride", "groom", "couple", "planner"] },
    reminders: {
      payments: { type: Boolean, default: true },
      digest: { type: Boolean, default: true },
      budgetAlerts: { type: Boolean, default: true },
      milestones: { type: Boolean, default: true },
      missingProof: { type: Boolean, default: true },
    },
    unsubscribedAllAt: Date,
  },
  { timestamps: true },
);

MemberSchema.index({ weddingId: 1, userId: 1 }, { unique: true });
MemberSchema.index({ userId: 1 });

export type MemberDoc = InferSchemaType<typeof MemberSchema>;
export const Member: Model<MemberDoc> = (models.Member as Model<MemberDoc>) ?? model("Member", MemberSchema);
