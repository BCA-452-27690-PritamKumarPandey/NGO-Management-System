import mongoose from "mongoose";

/**
 * Campaign model
 * --------------
 * Represents fundraising or collection campaigns with optional goals and
 * start/end dates. Kept simple for educational clarity.
 */

const campaignSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        description: { type: String },
        goalAmount: { type: Number, default: 0 },
        goalItems: { type: Number, default: 0 },
        isEmergency: { type: Boolean, default: false },
        startDate: { type: Date },
        endDate: { type: Date },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    { timestamps: true }
);

export default mongoose.model("Campaign", campaignSchema);
