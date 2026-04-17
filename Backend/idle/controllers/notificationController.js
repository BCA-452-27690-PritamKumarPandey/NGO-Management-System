import Notification from '../../models/Notification.js';

const buildAudienceQuery = (user) => {
    const role = (user?.role || '').toString().trim().toLowerCase();
    const userId = user?._id;
    const or = [];

    if (userId) {
        or.push({ recipientId: userId });
    }

    const roleAliases = [];
    if (role) {
        roleAliases.push(role);
        if (role === 'volunteer') roleAliases.push('volunter');
        if (role === 'volunter') roleAliases.push('volunteer');
        if (role === 'donor') roleAliases.push('doner');
        if (role === 'doner') roleAliases.push('donor');
    }

    if (roleAliases.length > 0) {
        or.push({ targetRole: { $in: roleAliases } });
        or.push({ targetRole: { $in: roleAliases.map(r => r.toUpperCase()) } });
        or.push({ targetRole: { $in: roleAliases.map(r => r.charAt(0).toUpperCase() + r.slice(1)) } });
    }

    // Shared or public notifications.
    or.push({ targetRole: { $in: ['all', 'ALL', 'All', 'public', 'PUBLIC', '*'] } });

    // Legacy records without explicit audience should still be visible.
    or.push({
        $and: [
            { $or: [{ recipientId: { $exists: false } }, { recipientId: null }] },
            { $or: [{ targetRole: { $exists: false } }, { targetRole: null }, { targetRole: '' }] }
        ]
    });

    return { $or: or };
};

/**
 * Notification Controller
 * -----------------------
 * Simple CRUD for user/role-targeted notifications. Provides helpers to
 * fetch, mark read, and delete notifications. Error logging is retained
 * to aid debugging while students study flows.
 */

export const getNotifications = async (req, res) => {
    try {
        const q = buildAudienceQuery(req.user);

        const notes = await Notification.find(q).sort({ createdAt: -1 });
        res.json(notes);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch notifications' });
    }
};

export const markNotificationRead = async (req, res) => {
    try {
        const { id } = req.params;
        const note = await Notification.findById(id);
        if (!note) return res.status(404).json({ message: 'Not found' });
        // allow only owner or role-targeted notes to be marked
        if (note.recipientId && String(note.recipientId) !== String(req.user._id)) return res.status(403).json({ message: 'Not authorized' });
        note.read = true;
        await note.save();
        res.json({ message: 'Marked read' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to mark read' });
    }
};

export const markAllRead = async (req, res) => {
    try {
        const q = buildAudienceQuery(req.user);
        await Notification.updateMany(q, { $set: { read: true } });
        res.json({ message: 'Marked all read' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to mark all read' });
    }
};

export const deleteNotifications = async (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ message: 'No ids provided' });

        // Build query to only delete notifications owned by user or targetRole matching
        const audience = buildAudienceQuery(req.user);
        const q = {
            _id: { $in: ids },
            $or: audience.$or
        };

        await Notification.deleteMany(q);
        res.json({ message: 'Deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to delete' });
    }
};

export const markMultipleRead = async (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ message: 'No ids provided' });

        // Build query to only mark notifications owned by user or targetRole matching
        const audience = buildAudienceQuery(req.user);
        const q = {
            _id: { $in: ids },
            $or: audience.$or
        };

        await Notification.updateMany(q, { $set: { read: true } });
        res.json({ message: 'Marked selected read' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to mark selected' });
    }
};

export const createNotification = async (req, res) => {
    try {
        const { userId, title, message, type } = req.body;

        if (!userId || !title || !message || !type) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, title, message, type'
            });
        }

        const notification = new Notification({
            recipientId: userId,
            title,
            message,
            type,
            read: false
        });

        await notification.save();

        res.status(201).json({
            success: true,
            data: notification,
            message: 'Notification created successfully'
        });
    } catch (error) {
        console.error('Error creating notification:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create notification'
        });
    }
};
