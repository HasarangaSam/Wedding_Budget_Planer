import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const PAYMENT_METHODS = ["bank-transfer", "cash", "card", "cheque", "online"] as const;

const SplitSchema = new Schema({ payerKey: String, cents: Number }, { _id: false });

const PaymentSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: "Vendor" },
    eventId: { type: Schema.Types.ObjectId, ref: "WeddingEvent" },
    label: { type: String, required: true, maxlength: 80 },
    amountCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // "late" and "due soon" are worked out from dueDate at read time, never stored.
    status: { type: String, enum: ["planned", "paid"], required: true },
    dueDate: Date,
    paidAt: Date,
    payerKey: { type: String, required: true },
    split: { type: [SplitSchema], default: undefined },
    method: { type: String, enum: PAYMENT_METHODS },
    reference: { type: String, maxlength: 60 },
    attachmentCount: { type: Number, default: 0 },
    remindersOff: { type: Boolean, default: false },
    snoozedUntil: Date,
    note: { type: String, maxlength: 500 },
    createdBy: { type: String, required: true },
    paidMarkedBy: String,
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

PaymentSchema.pre("validate", function () {
  if (this.status === "planned" && !this.dueDate) this.invalidate("dueDate", "A planned payment needs a due date");
  if (this.status === "paid" && !this.paidAt) this.invalidate("paidAt", "A paid payment needs a paid date");
  if (this.split?.length) {
    const total = this.split.reduce((sum, s) => sum + (s.cents ?? 0), 0);
    if (total !== this.amountCents) this.invalidate("split", "The split must add up to the amount");
  }
});

PaymentSchema.index({ weddingId: 1, status: 1, dueDate: 1 });
PaymentSchema.index({ weddingId: 1, categoryId: 1 });
PaymentSchema.index({ weddingId: 1, vendorId: 1, dueDate: 1 });
PaymentSchema.index({ status: 1, dueDate: 1 }); // daily reminder job
PaymentSchema.index({ weddingId: 1, status: 1, attachmentCount: 1 }); // missing proof

export type PaymentDoc = InferSchemaType<typeof PaymentSchema>;
export const Payment: Model<PaymentDoc> = (models.Payment as Model<PaymentDoc>) ?? model("Payment", PaymentSchema);
