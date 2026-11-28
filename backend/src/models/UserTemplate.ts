import mongoose, { type InferSchemaType } from 'mongoose';

// Appearance-only snapshot. Tweet text/media and device-local image URIs are
// deliberately excluded by the API contract before a document is created.
const userTemplateSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 48 },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

userTemplateSchema.index({ ownerId: 1, name: 1 }, { unique: true });

export type UserTemplateAttrs = InferSchemaType<typeof userTemplateSchema>;
export const UserTemplate = mongoose.model<UserTemplateAttrs>('UserTemplate', userTemplateSchema);
