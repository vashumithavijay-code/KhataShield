const express = require('express');
const {
  getNotifications,
  getUnreadCount,
  syncNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
  getPreferences,
  updatePreferences,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Static paths must precede parameterized /:id routes
router.get('/unread-count', getUnreadCount);
router.post('/sync', syncNotifications);
router.patch('/read-all', markAllAsRead);
router.delete('/read', clearReadNotifications);
router.route('/preferences').get(getPreferences).put(updatePreferences);

router.get('/', getNotifications);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

module.exports = router;
