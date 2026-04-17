import mongoose from "mongoose";

/**
 * Donation model
 * --------------
 * Represents a single donation item or monetary donation. Tracks lifecycle
 * status, assignment to volunteers, related campaign, photos/proofs and
 * a simple statusHistory array for auditing changes.
 */

const donationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ["clothes", "books", "food", "money", "others"],
    },
    customType: {
      type: String,
      required: false,
    },
    quantity: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "pending",
        "created",
        "approved",
        "assigned",
        "inProgress",
        "completed",
        "approvedByAdmin",
        "verified",
        "used",
      ],
      default: "pending",
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Volunteer",
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
    },
    usedFor: { type: String },
    completionProof: { type: String },
    beforePhotos: [{ type: String }],
    afterPhotos: [{ type: String }],
    statusHistory: [
      {
        status: { type: String },
        actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        actorRole: { type: String },
        note: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    verified: { type: Boolean, default: false },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    verifiedAt: { type: Date },
    pointsAwarded: { type: Number, default: 0 },
    // Payment information
    paymentMethod: {
      type: String,
      enum: ["paytm", "stripe", "cash", "bank_transfer"],
      default: "cash"
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "refunded"],
      default: "pending"
    },
    paymentId: { type: String }, // Transaction ID from payment gateway
    paymentAmount: { type: Number }, // Actual amount paid
    paymentCurrency: { type: String, default: "INR" },
    paymentDate: { type: Date },
    paymentGatewayResponse: { type: Object }, // Full response from payment gateway
    refundId: { type: String }, // Refund transaction ID if applicable
    refundAmount: { type: Number }, // Refund amount if applicable
    refundDate: { type: Date },
    // Cash on delivery fields
    deliveryAddress: {
      name: { type: String },
      phone: { type: String },
      address: { type: String },
      city: { type: String },
      state: { type: String },
      pincode: { type: String },
      instructions: { type: String }
    },
    // soft-delete metadata
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Soft-delete index
// donations with `deleted: true` are considered removed by admin but retained for history
donationSchema.index({ deleted: 1 });

export default mongoose.model("Donation", donationSchema);
