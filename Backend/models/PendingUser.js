import mongoose from 'mongoose';

const PendingUserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    password: { type: String, required: true }, // hashed
    role: { type: String, enum: ['Donor', 'Volunteer', 'Admin'], default: 'Donor' },
    phone: { type: String },
    location: { type: String },
    otpCode: { type: String },
    otpExpires: { type: Date },
}, { timestamps: true });

const PendingUser = mongoose.models.PendingUser || mongoose.model('PendingUser', PendingUserSchema);
export default PendingUser;
