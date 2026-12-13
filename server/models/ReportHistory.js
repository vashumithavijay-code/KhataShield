const mongoose = require('mongoose');

const REPORT_TYPES = [
  'complete_financial',
  'loan_statement',
  'repayment_history',
  'financial_health',
  'analytics',
  'complete_excel',
];

const REPORT_FORMATS = ['PDF', 'Excel'];

const reportHistorySchema = new mongoose.Schema(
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
    },
    reportName: {
      type: String,
      required: [true, 'Report name is required'],
      trim: true,
      maxlength: 160,
    },
    reportType: {
      type: String,
      required: [true, 'Report type is required'],
      enum: REPORT_TYPES,
    },
    format: {
      type: String,
      required: [true, 'Report format is required'],
      enum: REPORT_FORMATS,
    },
    dateRange: {
      type: String,
      default: 'all',
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

reportHistorySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('ReportHistory', reportHistorySchema);
module.exports.REPORT_TYPES = REPORT_TYPES;
module.exports.REPORT_FORMATS = REPORT_FORMATS;
