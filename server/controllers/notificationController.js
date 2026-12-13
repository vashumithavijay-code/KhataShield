const Notification = require('../models/Notification');
const User = require('../models/User');
const {
  validateNotificationQuery,
  validatePreferencesInput,
} = require('../validators/notificationValidator');
const {
  generateNotificationsForUser,
  getUserNotificationPreferences,
} = require('../services/notificationService');

const buildActiveExpiryFilter = () => ({
  $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
});

/**
 * Finds a notification by ID and enforces strict user ownership.
 */
const findOwnedNotificationOrFail = async (notificationId, userId, res) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    res.status(404).json({
      success: false,
      message: 'Notification not found.',
    });
    return null;
  }

  if (notification.user.toString() !== userId.toString()) {
    res.status(403).json({
      success: false,
      message: 'You are not authorized to access or modify this notification.',
    });
    return null;
  }

  return notification;
};

/**
 * GET /api/notifications
 * Lists notifications belonging to the authenticated user with filter and pagination.
 */
const getNotifications = async (req, res, next) => {
  try {
    const { isValid, error } = validateNotificationQuery(req.query);
    if (!isValid) {
      return res.status(400).json({ success: false, message: error });
    }

    const {
      filter = 'all',
      category = '',
      priority = '',
      page = '1',
      limit = '25',
    } = req.query;

    const baseQuery = {
      user: req.user._id,
      ...buildActiveExpiryFilter(),
    };

    const query = { ...baseQuery };
    if (filter === 'unread') query.isRead = false;
    if (filter === 'read') query.isRead = true;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .populate('loan', 'lenderName principalAmount repaymentStatus')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Notification.countDocuments(query),
      Notification.countDocuments({ ...baseQuery, isRead: false }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/notifications/unread-count
 * Returns the authenticated user's unread notification count.
 */
const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
      ...buildActiveExpiryFilter(),
    });

    return res.status(200).json({
      success: true,
      data: { unreadCount },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/notifications/sync
 * Evaluates current loans, schedules, and financial health for the user on demand.
 */
const syncNotifications = async (req, res, next) => {
  try {
    const { createdCount } = await generateNotificationsForUser(req.user._id);
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      isRead: false,
      ...buildActiveExpiryFilter(),
    });

    return res.status(200).json({
      success: true,
      message:
        createdCount > 0
          ? `${createdCount} new notification(s) generated.`
          : 'All notifications are up to date.',
      data: { createdCount, unreadCount },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Marks a single owned notification as read.
 */
const markAsRead = async (req, res, next) => {
  try {
    const notification = await findOwnedNotificationOrFail(
      req.params.id,
      req.user._id,
      res
    );
    if (!notification) return undefined;

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      data: { notification },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications belonging to the user as read.
 */
const markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      data: { modifiedCount: result.modifiedCount || 0 },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/notifications/:id
 * Deletes a single owned notification.
 */
const deleteNotification = async (req, res, next) => {
  try {
    const notification = await findOwnedNotificationOrFail(
      req.params.id,
      req.user._id,
      res
    );
    if (!notification) return undefined;

    await Notification.deleteOne({ _id: notification._id, user: req.user._id });

    return res.status(200).json({
      success: true,
      message: 'Notification deleted.',
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/notifications/read
 * Clears all read notifications belonging to the user.
 */
const clearReadNotifications = async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({
      user: req.user._id,
      isRead: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Cleared read notifications.',
      data: { deletedCount: result.deletedCount || 0 },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/notifications/preferences
 * Returns the user's notification category preferences.
 */
const getPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('notificationPreferences');
    const preferences = getUserNotificationPreferences(user);

    return res.status(200).json({
      success: true,
      data: { preferences },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PUT /api/notifications/preferences
 * Updates the user's notification category preferences.
 */
const updatePreferences = async (req, res, next) => {
  try {
    const { isValid, errors, updates } = validatePreferencesInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const setPayload = {};
    Object.entries(updates).forEach(([key, value]) => {
      setPayload[`notificationPreferences.${key}`] = value;
    });

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: setPayload },
      { returnDocument: 'after' }
    ).select('notificationPreferences');

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated.',
      data: {
        preferences: getUserNotificationPreferences(updatedUser),
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  syncNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
  getPreferences,
  updatePreferences,
};
