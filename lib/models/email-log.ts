import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** One row per email we decide to send. The unique idempotencyKey blocks duplicates. */
const EmailLogSchema = new Schema(
  {
    idempotencyKey: { type: String, required: true, maxlength: 256 },
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding" },
    userId: String,
    to: { type: String, required: true },
    type: {
      type: String,
      enum: ["daily", "invite", "password-reset"],
      required: true,
    },
    refId: Schema.Types.ObjectId,
    /** Item keys inside a daily email (e.g. "proof/<paymentId>"), so one-off notes are never repeated. */
    items: { type: [String], default: undefined },
    status: { type: String, enum: ["queued", "sent", "failed", "skipped"], default: "queued" },
    messageId: String,
    error: String,
    sendAfter: Date,
    sentAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

EmailLogSchema.index({ idempotencyKey: 1 }, { unique: true });
EmailLogSchema.index({ userId: 1, createdAt: -1 });
EmailLogSchema.index({ userId: 1, items: 1 });
EmailLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

export type EmailLogDoc = InferSchemaType<typeof EmailLogSchema>;
export const EmailLog: Model<EmailLogDoc> = (models.EmailLog as Model<EmailLogDoc>) ?? model("EmailLog", EmailLogSchema);
