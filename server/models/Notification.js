const mongoose = require('mongoose');

const NOTIFICATION_CATEGORIES = [
  'repayment_reminder',
  'overdue_alert',
  'financial_health',
  'loan_alert',
];

const NOTIFICATION_PRIORITIES = ['High', 'Medium', 'Low'];

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Authenticated user reference is required'],
      index: true,
    },
    loan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Loan',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Notification description is required'],
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    category: {
      type: String,
      required: [true, 'Notification category is required'],
      enum: {
        values: NOTIFICATION_CATEGORIES,
        message: 'Invalid notification category',
      },
      index: true,
    },
    priority: {
      type: String,
      required: true,
      enum: {
        values: NOTIFICATION_PRIORITIES,
        message: 'Priority must be High, Medium, or Low',
      },
      default: 'Medium',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
    scheduledFor: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    dedupeKey: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index(
  { user: 1, dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupeKey: { $gt: '' } },
  }
);

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_CATEGORIES = NOTIFICATION_CATEGORIES;
module.exports.NOTIFICATION_PRIORITIES = NOTIFICATION_PRIORITIES;
