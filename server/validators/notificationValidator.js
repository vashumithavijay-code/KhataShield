const {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PRIORITIES,
} = require('../models/Notification');

const VALID_FILTERS = ['all', 'unread', 'read'];
const PREFERENCE_KEYS = [
  'repaymentReminders',
  'overdueAlerts',
  'financialHealthAlerts',
  'loanAlerts',
];

const validateNotificationQuery = (query = {}) => {
  const filter = query.filter || 'all';
  if (!VALID_FILTERS.includes(filter)) {
    return { isValid: false, error: 'Filter must be all, unread, or read.' };
  }

  if (query.category && !NOTIFICATION_CATEGORIES.includes(query.category)) {
    return { isValid: false, error: 'Invalid notification category filter.' };
  }

  if (query.priority && !NOTIFICATION_PRIORITIES.includes(query.priority)) {
    return { isValid: false, error: 'Priority filter must be High, Medium, or Low.' };
  }

  return { isValid: true, error: null };
};

const validatePreferencesInput = (body = {}) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];
  const updates = {};

  PREFERENCE_KEYS.forEach((key) => {
    if (safeBody[key] !== undefined) {
      if (typeof safeBody[key] !== 'boolean') {
        errors.push({
          field: key,
          message: `${key} must be a boolean value (true or false).`,
        });
      } else {
        updates[key] = safeBody[key];
      }
    }
  });

  if (Object.keys(updates).length === 0 && errors.length === 0) {
    errors.push({
      field: 'preferences',
      message: 'Provide at least one notification preference to update.',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
    updates,
  };
};

module.exports = {
  validateNotificationQuery,
  validatePreferencesInput,
  PREFERENCE_KEYS,
};
