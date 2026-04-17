import mongoose from "mongoose";

/**
 * Social Share model
 * -----------------
 * Tracks social media shares and referral tracking
 */

const socialShareSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["campaign", "donation", "volunteer", "certificate", "impact"],
      required: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    platform: {
      type: String,
      enum: ["facebook", "twitter", "instagram", "linkedin", "whatsapp", "email", "copy_link"],
      required: true,
    },
    shareUrl: { type: String, required: true },
    title: { type: String },
    description: { type: String },
    imageUrl: { type: String },
    referralCode: { type: String, unique: true, sparse: true },
    clicks: { type: Number, default: 0 },
    conversions: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

// Indexes for efficient queries
socialShareSchema.index({ userId: 1, type: 1 });
socialShareSchema.index({ referralCode: 1 });
socialShareSchema.index({ platform: 1, createdAt: -1 });

export default mongoose.model("SocialShare", socialShareSchema);
