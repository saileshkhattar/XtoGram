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
    googleId: { type: String, unique: true, sparse: true },
    passwordResetCode: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    passwordResetAttempts: { type: Number, select: false },
    passwordChangeCode: { type: String, select: false },
    passwordChangeExpires: { type: Date, select: false },
    passwordChangeAttempts: { type: Number, select: false },
    templateDefaults: { type: Map, of: String },
    fetchDay: { type: String, select: false },
    dailyFetchCount: { type: Number, select: false },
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
