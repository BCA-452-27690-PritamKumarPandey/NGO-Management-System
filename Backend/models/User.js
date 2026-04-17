import mongoose from "mongoose";

/**
 * User model schema
 * -----------------
 * Fields:
 * - `name`, `email`, `password`: basic auth fields
 * - `phone`, `location`: required for non-admin users
 * - `role`: one of Donor/Volunteer/Admin
 * - `isVerified`, `otp*`, `resetPassword*`: common verification/reset fields
 * - `profilePhoto`: URL to uploaded avatar
 * - `notificationPrefs`: example nested object for preference flags
 *
 * This schema is intentionally straightforward to help students map model -> controller.
 */

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String }, // Made optional for Google OAuth users
    phone: { type: Number, required: function () { return this.role !== "Admin" && !this.googleId; } },
    location: { type: String, required: function () { return this.role !== "Admin" && !this.googleId; } },
    role: {
      type: String,
      enum: ["Donor", "Volunteer", "Admin"],
      default: "Donor",
    },
    isVerified: { type: Boolean, default: false },
    otpCode: { type: String },
    otpExpires: { type: Date },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    googleId: { type: String, unique: true, sparse: true }, // Google OAuth ID
    profilePhoto: { type: String },
    profilePhotoPublicId: { type: String },
    stripeCustomerId: { type: String, unique: true, sparse: true }, // Stripe customer ID
    notificationPrefs: {
      inApp: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
