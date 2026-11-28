import mongoose, { type HydratedDocument, type InferSchemaType } from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String },
    passwordChangeCode: { type: String, select: false },
    passwordChangeExpires: { type: Date, select: false },
    passwordChangeAttempts: { type: Number, select: false },
    templateDefaults: { type: Map, of: String },
    defaultTemplate: { type: String },
    name: { type: String, default: "" },
    provider: { type: String, enum: ["password", "google"], required: true },
    emailVerified: { type: Boolean, default: false },
    tier: { type: String, enum: ["free", "premium"], default: "free" },
  },
  { timestamps: true },
);

export type UserAttrs = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserAttrs>;

export const User = mongoose.model<UserAttrs>("User", userSchema);
