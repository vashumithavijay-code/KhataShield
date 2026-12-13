const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false,
    },
    businessOrOccupation: {
      type: String,
      trim: true,
      maxlength: [100, 'Occupation cannot exceed 100 characters'],
      default: '',
    },
    monthlyIncome: {
      type: Number,
      min: [0, 'Monthly income cannot be negative'],
      default: null,
    },
    monthlyExpenses: {
      type: Number,
      min: [0, 'Monthly expenses cannot be negative'],
      default: null,
    },
    savingsGoal: {
      type: Number,
      min: [0, 'Savings goal cannot be negative'],
      default: null,
    },
    extraDebtBudget: {
      type: Number,
      min: [0, 'Extra debt budget cannot be negative'],
      default: 0,
    },
    notificationPreferences: {
      repaymentReminders: { type: Boolean, default: true },
      overdueAlerts: { type: Boolean, default: true },
      financialHealthAlerts: { type: Boolean, default: true },
      loanAlerts: { type: Boolean, default: true },
    },
    lastSnapshotScore: {
      type: Number,
      default: null,
    },
    lastSnapshotDebt: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Hash the user's password before saving if it is new or modified (async hook without deprecated next() for Mongoose 9)
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Compares a plain-text password with the user's hashed password.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
