import mongoose from "mongoose";

/**
 * Analytics model
 * --------------
 * Tracks donation trends, user engagement, and campaign performance
 */

const analyticsSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, default: Date.now },
    type: {
      type: String,
      enum: ["donation", "volunteer", "campaign", "user"],
      required: true,
    },
    metric: { type: String, required: true }, // e.g., "total_amount", "new_users", "active_volunteers"
    value: { type: Number, required: true },
    metadata: {
      campaignId: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign" },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      category: String, // e.g., "clothes", "books", "food", "money"
      location: String,
    },
  },
  { timestamps: true }
);

// Index for efficient queries
analyticsSchema.index({ date: 1, type: 1, metric: 1 });

export default mongoose.model("Analytics", analyticsSchema);
