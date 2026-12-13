const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Authenticated user reference is required'],
      index: true,
    },
    lenderName: {
      type: String,
      required: [true, 'Lender name is required'],
      trim: true,
      minlength: [2, 'Lender name must be at least 2 characters'],
      maxlength: [120, 'Lender name cannot exceed 120 characters'],
    },
    principalAmount: {
      type: Number,
      required: [true, 'Principal amount is required'],
      min: [1, 'Principal amount must be greater than 0'],
      max: [1000000000, 'Principal amount exceeds supported limit'],
    },
    interestInputType: {
      type: String,
      enum: {
        values: ['rate', 'amount'],
        message: 'Interest input type must be either rate or amount',
      },
      default: 'rate',
    },
    interestRate: {
      type: Number,
      min: [0, 'Interest rate cannot be negative'],
      max: [1000, 'Interest rate exceeds supported limit'],
      default: 0,
    },
    interestRatePeriod: {
      type: String,
      enum: {
        values: ['monthly', 'annual'],
        message: 'Interest rate period must be monthly or annual',
      },
      default: 'annual',
    },
    interestAmount: {
      type: Number,
      min: [0, 'Interest amount cannot be negative'],
      default: 0,
    },
    interestMethod: {
      type: String,
      required: [true, 'Interest calculation method is required'],
      enum: {
        values: ['simple', 'compound', 'flat_amount'],
        message: 'Interest method must be simple, compound, or flat_amount',
      },
      default: 'simple',
    },
    loanDate: {
      type: Date,
      required: [true, 'Loan date is required'],
    },
    repaymentFrequency: {
      type: String,
      required: [true, 'Repayment frequency is required'],
      enum: {
        values: ['daily', 'weekly', 'monthly', 'lump_sum'],
        message: 'Repayment frequency must be daily, weekly, monthly, or lump_sum',
      },
      default: 'monthly',
    },
    repaymentAmount: {
      type: Number,
      min: [0, 'Repayment amount cannot be negative'],
      default: 0,
    },
    loanDurationValue: {
      type: Number,
      required: [true, 'Loan duration is required'],
      min: [1, 'Loan duration must be at least 1'],
      max: [3650, 'Loan duration exceeds supported limit'],
    },
    loanDurationUnit: {
      type: String,
      required: [true, 'Loan duration unit is required'],
      enum: {
        values: ['days', 'weeks', 'months', 'years'],
        message: 'Duration unit must be days, weeks, months, or years',
      },
      default: 'months',
    },
    additionalCharges: {
      type: Number,
      min: [0, 'Additional charges cannot be negative'],
      default: 0,
    },
    termsClarity: {
      type: String,
      enum: {
        values: ['clear', 'verbal_only', 'unclear'],
        message: 'Terms clarity must be clear, verbal_only, or unclear',
      },
      default: 'clear',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    repaymentStatus: {
      type: String,
      enum: {
        values: ['active', 'completed', 'overdue', 'defaulted'],
        message: 'Repayment status must be active, completed, overdue, or defaulted',
      },
      default: 'active',
    },
    totalPaid: {
      type: Number,
      min: [0, 'Total paid cannot be negative'],
      default: 0,
    },
    lastPaymentDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

loanSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Loan', loanSchema);
