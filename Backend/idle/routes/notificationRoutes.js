import express from 'express';
import { getNotifications, markNotificationRead, markAllRead, deleteNotifications, markMultipleRead } from '../controllers/notificationController.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { testNotificationSystem } from '../../utils/testNotification.js';

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: "OK", message: "Notification routes are working" });
});

router.get('/', authMiddleware, getNotifications);
router.patch('/:id/read', authMiddleware, markNotificationRead);
router.patch('/markAllRead', authMiddleware, markAllRead);
router.post('/delete', authMiddleware, deleteNotifications);
router.post('/markRead', authMiddleware, markMultipleRead);
router.post('/test', authMiddleware, testNotificationSystem);

export default router;
