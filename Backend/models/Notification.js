import mongoose from 'mongoose';

/**
 * Notification model
 * ------------------
 * Simple model for sending messages to users or role-targeted groups.
 * Fields: recipientId (user), targetRole (string), title, message, data, read
 */
const notificationSchema = new mongoose.Schema({
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    targetRole: { type: String, required: false },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String },
    data: { type: mongoose.Schema.Types.Mixed },
    read: { type: Boolean, default: false },
    channel: { type: String, default: 'inapp' },
}, { timestamps: true });

export default mongoose.model('Notification', notificationSchema);
