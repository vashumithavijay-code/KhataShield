const Notification = require('../models/Notification');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const User = require('../models/User');
const { round2 } = require('./loanCalculatorService');
const { buildRepaymentScheduleAndSummary } = require('./repaymentService');
const { evaluateFinancialHealth } = require('./financialHealthService');

const DEFAULT_PREFERENCES = {
  repaymentReminders: true,
  overdueAlerts: true,
  financialHealthAlerts: true,
  loanAlerts: true,
};

const getUserNotificationPreferences = (user) => ({
  repaymentReminders: user?.notificationPreferences?.repaymentReminders ?? true,
  overdueAlerts: user?.notificationPreferences?.overdueAlerts ?? true,
  financialHealthAlerts: user?.notificationPreferences?.financialHealthAlerts ?? true,
  loanAlerts: user?.notificationPreferences?.loanAlerts ?? true,
});

const toDayKey = (dateInput, timeZone = process.env.NOTIFICATION_TZ || 'UTC') => {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '';
  try {
    // en-CA formats YYYY-MM-DD cleanly
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
  } catch {
    return dt.toISOString().split('T')[0];
  }
};

const diffDaysFromKeys = (targetKey, todayKey) => {
  const t = new Date(`${targetKey}T00:00:00Z`);
  const b = new Date(`${todayKey}T00:00:00Z`);
  return Math.round((t - b) / (1000 * 60 * 60 * 24));
};

const formatRupees = (amount) =>
  `₹${Number(round2(amount)).toLocaleString('en-IN')}`;

/**
 * Pure generator: builds notification candidates from real user, loan, and repayment data
 * while respecting disabled user notification categories.
 */
const buildNotificationCandidates = (
  user,
  loans = [],
  repayments = [],
  referenceDate = new Date()
) => {
  const prefs = getUserNotificationPreferences(user);
  const todayKey = toDayKey(referenceDate);
  const candidates = [];

  const repaymentsByLoan = new Map();
  repayments.forEach((rep) => {
    const key = rep.loan?.toString ? rep.loan.toString() : String(rep.loan);
    const list = repaymentsByLoan.get(key) || [];
    list.push(rep);
    repaymentsByLoan.set(key, list);
  });

  loans.forEach((loanDoc) => {
    const loan = loanDoc.toObject ? loanDoc.toObject() : loanDoc;
    const loanId = loan._id.toString();
    const loanReps = repaymentsByLoan.get(loanId) || [];

    const { calculation, repaymentSummary, schedule } = buildRepaymentScheduleAndSummary(
      loan,
      loanReps,
      referenceDate
    );

    const isCompleted =
      loan.repaymentStatus === 'completed' || repaymentSummary.remainingBalance <= 0.01;

    // 1. Loan Completed Alert
    if (prefs.loanAlerts && isCompleted) {
      candidates.push({
        loan: loan._id,
        title: `Loan Completed: ${loan.lenderName}`,
        description: `All ${formatRupees(repaymentSummary.totalRepaymentDue)} for ${loan.lenderName} has been repaid.`,
        category: 'loan_alert',
        priority: 'Low',
        scheduledFor: referenceDate,
        expiresAt: null,
        dedupeKey: `loan_completed:${loanId}`,
      });
    }

    if (isCompleted) {
      return;
    }

    // 2. High Interest Burden Alert
    if (prefs.loanAlerts && calculation.allInEffectiveAnnualRate >= 36) {
      candidates.push({
        loan: loan._id,
        title: `High Interest Burden: ${loan.lenderName}`,
        description: `Effective annual borrowing cost is ${calculation.allInEffectiveAnnualRate}%. Consider prioritizing early payoff.`,
        category: 'loan_alert',
        priority: calculation.allInEffectiveAnnualRate >= 60 ? 'High' : 'Medium',
        scheduledFor: referenceDate,
        expiresAt: null,
        dedupeKey: `high_interest:${loanId}:${Math.round(calculation.allInEffectiveAnnualRate)}`,
      });
    }

    // 3. Schedule-based Repayment Reminders & Overdue Alerts (never alert for Paid installments)
    schedule.forEach((row) => {
      if (row.status === 'Paid' || row.remainingAmount <= 0.01) {
        return;
      }

      const dueKey = toDayKey(row.dueDate);
      const daysUntilDue = diffDaysFromKeys(dueKey, todayKey);
      const expiry = new Date(row.dueDate);
      expiry.setDate(expiry.getDate() + 30);

      if (prefs.repaymentReminders && daysUntilDue === 0) {
        candidates.push({
          loan: loan._id,
          title: `Repayment Due Today: ${loan.lenderName}`,
          description: `Installment #${row.installmentNumber} of ${formatRupees(row.remainingAmount)} is due today (${dueKey}).`,
          category: 'repayment_reminder',
          priority: 'High',
          scheduledFor: row.dueDate,
          expiresAt: expiry,
          dedupeKey: `due_today:${loanId}:${row.installmentNumber}:${dueKey}`,
        });
      } else if (prefs.repaymentReminders && daysUntilDue > 0 && daysUntilDue <= 3) {
        candidates.push({
          loan: loan._id,
          title: `Upcoming Repayment: ${loan.lenderName}`,
          description: `Installment #${row.installmentNumber} of ${formatRupees(row.remainingAmount)} is due in ${daysUntilDue} day(s) on ${dueKey}.`,
          category: 'repayment_reminder',
          priority: 'Medium',
          scheduledFor: row.dueDate,
          expiresAt: expiry,
          dedupeKey: `upcoming:${loanId}:${row.installmentNumber}:${dueKey}`,
        });
      }

      if (prefs.overdueAlerts && daysUntilDue < 0) {
        candidates.push({
          loan: loan._id,
          title: `Overdue Installment: ${loan.lenderName}`,
          description: `Installment #${row.installmentNumber} (${formatRupees(row.remainingAmount)} remaining) missed its due date of ${dueKey}.`,
          category: 'overdue_alert',
          priority: 'High',
          scheduledFor: row.dueDate,
          expiresAt: null,
          dedupeKey: `overdue:${loanId}:${row.installmentNumber}:${dueKey}`,
        });
      }
    });
  });

  // 4. Financial Health & Outstanding Debt Change Alerts
  const evaluation = evaluateFinancialHealth(user, loans, repayments, referenceDate);
  const currentDebt = evaluation.debtOverview.totalOutstandingDebt;
  const currentScore = evaluation.healthScore.score;

  if (
    prefs.loanAlerts &&
    user?.lastSnapshotDebt !== null &&
    user?.lastSnapshotDebt !== undefined &&
    user.lastSnapshotDebt > 0 &&
    currentDebt >= user.lastSnapshotDebt * 1.25
  ) {
    candidates.push({
      loan: null,
      title: 'Outstanding Debt Increased Significantly',
      description: `Your total outstanding debt increased from ${formatRupees(user.lastSnapshotDebt)} to ${formatRupees(currentDebt)}.`,
      category: 'loan_alert',
      priority: 'High',
      scheduledFor: referenceDate,
      expiresAt: null,
      dedupeKey: `debt_surge:${todayKey}:${Math.round(currentDebt)}`,
    });
  }

  if (prefs.financialHealthAlerts && evaluation.healthScore.status === 'calculated') {
    if (
      user?.lastSnapshotScore !== null &&
      user?.lastSnapshotScore !== undefined &&
      Math.abs(currentScore - user.lastSnapshotScore) >= 10
    ) {
      const improved = currentScore > user.lastSnapshotScore;
      candidates.push({
        loan: null,
        title: `Financial Health Score ${improved ? 'Improved' : 'Decreased'}`,
        description: `Your Financial Health Score changed from ${user.lastSnapshotScore}/100 to ${currentScore}/100 (${evaluation.healthScore.category}).`,
        category: 'financial_health',
        priority: improved ? 'Low' : 'High',
        scheduledFor: referenceDate,
        expiresAt: null,
        dedupeKey: `health_change:${todayKey}:${currentScore}`,
      });
    }

    if (currentScore < 45) {
      candidates.push({
        loan: null,
        title: `Financial Health Alert (${evaluation.healthScore.category})`,
        description: `Your Financial Health Score is ${currentScore}/100 with a ${evaluation.dtiAnalysis.dtiRatio}% Debt-to-Income ratio.`,
        category: 'financial_health',
        priority: 'High',
        scheduledFor: referenceDate,
        expiresAt: null,
        dedupeKey: `health_low:${todayKey}:${evaluation.healthScore.category}`,
      });
    }
  }

  return {
    candidates,
    snapshotDebt: currentDebt,
    snapshotScore: currentScore,
  };
};

/**
 * Persists only genuinely new notifications using dedupeKey uniqueness.
 */
const upsertUserNotifications = async (userId, candidates = []) => {
  if (candidates.length === 0) return 0;

  const keys = candidates.map((c) => c.dedupeKey).filter(Boolean);
  const existing = await Notification.find({
    user: userId,
    dedupeKey: { $in: keys },
  })
    .select('dedupeKey')
    .lean();

  const existingSet = new Set(existing.map((doc) => doc.dedupeKey));
  const toInsert = candidates
    .filter((c) => !c.dedupeKey || !existingSet.has(c.dedupeKey))
    .map((c) => ({
      user: userId,
      ...c,
    }));

  if (toInsert.length === 0) return 0;

  try {
    const inserted = await Notification.insertMany(toInsert, { ordered: false });
    return inserted.length;
  } catch (error) {
    // Ignore duplicate key races cleanly while rethrowing unexpected errors
    if (error.code === 11000) {
      return error.insertedDocs ? error.insertedDocs.length : 0;
    }
    throw error;
  }
};

/**
 * Generates and stores notifications for a specific user from MongoDB records.
 */
const generateNotificationsForUser = async (userId, referenceDate = new Date()) => {
  const [user, loans, repayments] = await Promise.all([
    User.findById(userId).select('-password'),
    Loan.find({ user: userId }).sort({ createdAt: -1 }),
    Repayment.find({ user: userId }).sort({ paymentDate: 1, createdAt: 1 }),
  ]);

  if (!user) return { createdCount: 0 };

  const { candidates, snapshotDebt, snapshotScore } = buildNotificationCandidates(
    user,
    loans,
    repayments,
    referenceDate
  );

  const createdCount = await upsertUserNotifications(user._id, candidates);

  // Update snapshot markers only when changed
  const shouldUpdateSnapshot =
    user.lastSnapshotDebt !== snapshotDebt || user.lastSnapshotScore !== snapshotScore;

  if (shouldUpdateSnapshot) {
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          lastSnapshotDebt: snapshotDebt,
          lastSnapshotScore: snapshotScore,
        },
      }
    );
  }

  return { createdCount };
};

module.exports = {
  DEFAULT_PREFERENCES,
  getUserNotificationPreferences,
  buildNotificationCandidates,
  upsertUserNotifications,
  generateNotificationsForUser,
  toDayKey,
};
