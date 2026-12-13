const mongoose = require('mongoose');

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Other'];

const repaymentSchema = new mongoose.Schema(
  {
    loan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Loan',
      required: [true, 'Loan reference is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Authenticated user reference is required'],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0.01, 'Payment amount must be greater than 0'],
      max: [1000000000, 'Payment amount exceeds supported limit'],
    },
    paymentDate: {
      type: Date,
      required: [true, 'Payment date is required'],
    },
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: {
        values: PAYMENT_METHODS,
        message: 'Payment method must be Cash, Bank Transfer, UPI, or Other',
      },
      default: 'Cash',
    },
    transactionReference: {
      type: String,
      trim: true,
      maxlength: [100, 'Transaction reference cannot exceed 100 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

repaymentSchema.index({ loan: 1, paymentDate: -1 });
repaymentSchema.index({ user: 1, paymentDate: -1 });
repaymentSchema.index(
  { loan: 1, transactionReference: 1 },
  {
    unique: true,
    partialFilterExpression: { transactionReference: { $gt: '' } },
  }
);

module.exports = mongoose.model('Repayment', repaymentSchema);
