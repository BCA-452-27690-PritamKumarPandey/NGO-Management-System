import mongoose from 'mongoose';

/**
 * Certificate model
 * -----------------
 * Stores certificate metadata for donors and volunteers. The actual PDF
 * files are written under `uploads/certificates` and their path is stored
 * in `filePath` when issued.
 */

const certificateSchema = new mongoose.Schema({
    ngoName: { type: String },
    ngoLogo: { type: String },
    recipientName: { type: String, required: true },
    recipientUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['Donor', 'Volunteer'], required: true },
    donationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation' },
    taskCompletionDate: { type: Date },
    uniqueId: { type: String, required: true, unique: true, index: true },
    filePath: { type: String },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'issued'], default: 'pending' },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    adminSignature: { type: String },
    issuedAt: { type: Date },
    previewData: { type: Object },
}, { timestamps: true });

export default mongoose.model('Certificate', certificateSchema);
