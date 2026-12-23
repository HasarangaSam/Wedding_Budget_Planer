import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const CATEGORY_KEYS = [
  "venue", "liquor", "photo", "decor", "bride", "groom", "jewellery", "music", "rituals",
  "cake", "invitations", "transport", "gifts", "honeymoon", "buffer", "mehendi", "custom",
] as const;

const CategorySchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    key: { type: String, enum: CATEGORY_KEYS, required: true },
    name: { type: String, required: true, maxlength: 40 },
    icon: { type: String, required: true },
    plannedCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    sortOrder: { type: Number, default: 0 },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

CategorySchema.index({ weddingId: 1, sortOrder: 1 });

export type CategoryDoc = InferSchemaType<typeof CategorySchema>;
export const Category: Model<CategoryDoc> = (models.Category as Model<CategoryDoc>) ?? model("Category", CategorySchema);
