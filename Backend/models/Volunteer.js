import mongoose from "mongoose";

/**
 * Volunteer model
 * ---------------
 * Stores volunteer profile details, points, ratings and feedback array.
 * Feedback objects include donor references and visibility flags for moderation.
 */

const volunteerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  skills: [String],
  availability: String,
  points: { type: Number, default: 0 },
  // feedbacks from donors
  feedbacks: [
    {
      donorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      donationId: { type: mongoose.Schema.Types.ObjectId, ref: "Donation" },
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String },
      visible: { type: Boolean, default: true },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  averageRating: { type: Number, default: 0 },
  ratingsCount: { type: Number, default: 0 },
});

export default mongoose.model("Volunteer", volunteerSchema);
