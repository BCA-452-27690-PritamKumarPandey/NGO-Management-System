import mongoose from "mongoose";

/**
 * VolunteerNeed model
 * -------------------
 * Represents a need/request submitted by volunteers or community members.
 * Includes optional distribution info, status and timestamps.
 */

const volunteerNeedSchema = new mongoose.Schema({
    volunteerId: { type: String, required: true },
    volunteerName: { type: String, required: true },
    contactNumber: { type: String, required: true },

    area: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String },

    latitude: { type: Number },
    longitude: { type: Number },

    needTypes: [{ type: String, required: true }],
    description: { type: String },
    peopleAffected: { type: Number },
    urgency: { type: String, enum: ["Low", "Medium", "High", "Emergency"], default: "Medium" },
    estimatedCost: { type: Number },

    photos: [{ type: String }],
    video: { type: String },

    // Distribution information - optional, added so admin and volunteers
    // can track which NGO/actor was assigned to fulfill the need and
    // store proof/feedback of distribution.
    distribution: {
        assignedTo: { type: String },
        ngoName: { type: String },
        ngoContact: { type: String },
        assignedAt: { type: Date },
        expectedCompletion: { type: Date },
        resources: [{ type: { type: String }, quantity: { type: String } }],
        actualCompletion: { type: Date },
        feedback: {
            rating: { type: Number },
            comment: { type: String },
            photos: { type: Number },
            ngoFeedback: { type: String }
        },
        distributionProof: [{ type: String }]
    },

    beneficiaryName: { type: String },
    ageGroup: { type: String },
    category: { type: String },
    govId: { type: String },

    isDeclared: { type: Boolean, required: true },
    timestamp: { type: Date, default: Date.now }
});

export default mongoose.model("VolunteerNeed", volunteerNeedSchema);
