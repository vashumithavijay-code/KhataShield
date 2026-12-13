const mongoose = require('mongoose');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const { validateRepaymentInput } = require('../validators/repaymentValidator');
const { calculateLoanMetrics, round2 } = require('../services/loanCalculatorService');
const { buildRepaymentScheduleAndSummary } = require('../services/repaymentService');
const { generateNotificationsForUser } = require('../services/notificationService');
const { findOwnedLoanOrFail } = require('./loanController');

/**
 * Runs a database operation inside a MongoDB transaction when supported (replica set / Atlas),
 * falling back cleanly if the connected server is standalone.
 */
const runWithOptionalTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const isUnsupportedTx =
      error?.code === 20 ||
      (typeof error?.message === 'string' &&
        error.message.includes('Transaction numbers are only allowed'));
    if (isUnsupportedTx) {
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

/**
 * POST /api/loans/:loanId/repayments
 * Records a full or partial repayment against an owned loan with overpayment and concurrency protection.
 */
const createRepayment = async (req, res, next) => {
  try {
    const { isValid, errors } = validateRepaymentInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const loanCheck = await findOwnedLoanOrFail(req.params.loanId, req.user._id, res);
    if (!loanCheck) return undefined;

    const amount = round2(Number(req.body.amount));
    const paymentDate = new Date(req.body.paymentDate);
    const paymentMethod = req.body.paymentMethod || 'Cash';
    const transactionReference =
      typeof req.body.transactionReference === 'string'
        ? req.body.transactionReference.trim()
        : '';
    const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : '';

    const txResult = await runWithOptionalTransaction(async (session) => {
      const loanQuery = Loan.findById(req.params.loanId);
      if (session) loanQuery.session(session);
      const loan = await loanQuery;

      if (!loan) {
        const err = new Error('Loan not found.');
        err.statusCode = 404;
        throw err;
      }

      if (loan.user.toString() !== req.user._id.toString()) {
        const err = new Error('You are not authorized to record payments for this loan.');
        err.statusCode = 403;
        throw err;
      }

      if (transactionReference) {
        const dupQuery = Repayment.findOne({
          loan: loan._id,
          transactionReference,
        });
        if (session) dupQuery.session(session);
        const existingRef = await dupQuery;
        if (existingRef) {
          const err = new Error(
            'A repayment with this transaction reference already exists for this loan.'
          );
          err.statusCode = 409;
          throw err;
        }
      }

      const existingQuery = Repayment.find({ loan: loan._id }).sort({
        paymentDate: 1,
        createdAt: 1,
      });
      if (session) existingQuery.session(session);
      const existingRepayments = await existingQuery;

      const calc = calculateLoanMetrics(loan);
      const totalRepaymentDue = round2(calc.totalRepayment);
      const currentPaid = round2(
        existingRepayments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
      );
      const remainingBefore = round2(Math.max(0, totalRepaymentDue - currentPaid));

      if (remainingBefore <= 0.005) {
        const err = new Error('This loan is already fully repaid.');
        err.statusCode = 400;
        throw err;
      }

      if (amount > remainingBefore + 0.005) {
        const err = new Error(
          `Payment amount (${amount}) exceeds the remaining balance of ${remainingBefore}.`
        );
        err.statusCode = 400;
        throw err;
      }

      const repaymentDoc = new Repayment({
        loan: loan._id,
        user: req.user._id,
        amount,
        paymentDate,
        paymentMethod,
        transactionReference,
        notes,
      });

      const savedRepayment = session
        ? await repaymentDoc.save({ session })
        : await repaymentDoc.save();

      const newTotalPaid = round2(currentPaid + amount);
      const newRemaining = round2(Math.max(0, totalRepaymentDue - newTotalPaid));
      const storedPaidBefore = round2(Number(loan.totalPaid) || 0);

      const totalPaidFilter =
        storedPaidBefore === 0
          ? { $or: [{ totalPaid: 0 }, { totalPaid: { $exists: false } }] }
          : { totalPaid: storedPaidBefore };

      const nextLastPaymentDate =
        !loan.lastPaymentDate || paymentDate > new Date(loan.lastPaymentDate)
          ? paymentDate
          : loan.lastPaymentDate;

      const nextStatus =
        newRemaining <= 0.01 ? 'completed' : loan.repaymentStatus;

      const updatedLoan = await Loan.findOneAndUpdate(
        {
          _id: loan._id,
          user: req.user._id,
          ...totalPaidFilter,
        },
        {
          $set: {
            totalPaid: newTotalPaid,
            lastPaymentDate: nextLastPaymentDate,
            repaymentStatus: nextStatus,
          },
        },
        { returnDocument: 'after', session: session || undefined }
      );

      if (!updatedLoan) {
        if (!session) {
          await Repayment.deleteOne({ _id: savedRepayment._id });
        }
        const err = new Error('Concurrent repayment detected. Please retry your payment.');
        err.statusCode = 409;
        throw err;
      }

      const updatedRepayments = [...existingRepayments, savedRepayment];
      const scheduleBundle = buildRepaymentScheduleAndSummary(updatedLoan, updatedRepayments);

      return {
        repayment: savedRepayment,
        loan: updatedLoan,
        ...scheduleBundle,
      };
    });

    await generateNotificationsForUser(req.user._id).catch(() => {});

    return res.status(201).json({
      success: true,
      message: txResult.repaymentSummary.isFullyPaid
        ? 'Final payment recorded. Loan is now marked completed.'
        : 'Repayment recorded successfully.',
      data: {
        repayment: txResult.repayment,
        repaymentSummary: txResult.repaymentSummary,
        scheduleSummary: txResult.scheduleSummary,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/loans/:loanId/repayments
 * Returns repayment history, outstanding balance breakdown, and repayment schedule for an owned loan.
 */
const getLoanRepayments = async (req, res, next) => {
  try {
    const loan = await findOwnedLoanOrFail(req.params.loanId, req.user._id, res);
    if (!loan) return undefined;

    const repayments = await Repayment.find({
      loan: loan._id,
      user: req.user._id,
    }).sort({ paymentDate: 1, createdAt: 1 });

    const { calculation, repaymentSummary, schedule, scheduleSummary } =
      buildRepaymentScheduleAndSummary(loan, repayments);

    return res.status(200).json({
      success: true,
      data: {
        loan: loan.toObject(),
        calculation,
        repaymentSummary,
        scheduleSummary,
        schedule,
        repayments: [...repayments].reverse(),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/repayments
 * Returns all repayments belonging to the user along with portfolio repayment overview & analytics.
 */
const getAllRepayments = async (req, res, next) => {
  try {
    const { loanId = '', paymentMethod = '', search = '' } = req.query;

    const [loans, allRepayments] = await Promise.all([
      Loan.find({ user: req.user._id }).sort({ createdAt: -1 }),
      Repayment.find({ user: req.user._id })
        .populate('loan', 'lenderName principalAmount repaymentFrequency repaymentStatus')
        .sort({ paymentDate: -1, createdAt: -1 }),
    ]);

    const repaymentsByLoan = new Map();
    allRepayments.forEach((rep) => {
      const id = rep.loan?._id ? rep.loan._id.toString() : rep.loan?.toString();
      if (!id) return;
      const list = repaymentsByLoan.get(id) || [];
      list.push(rep);
      repaymentsByLoan.set(id, list);
    });

    let totalAmountDue = 0;
    let totalAmountPaid = 0;
    let outstandingBalance = 0;
    let upcomingPaymentsCount = 0;
    let overduePaymentsCount = 0;

    const paymentStatusDistribution = {
      Paid: 0,
      'Partially Paid': 0,
      Pending: 0,
      Overdue: 0,
    };

    const paidVsOutstandingByLoan = [];
    const upcomingInstallments = [];
    const overdueInstallments = [];

    loans.forEach((loanDoc) => {
      const loanIdStr = loanDoc._id.toString();
      const loanReps = [...(repaymentsByLoan.get(loanIdStr) || [])].reverse();
      const { repaymentSummary, schedule, scheduleSummary } =
        buildRepaymentScheduleAndSummary(loanDoc, loanReps);

      totalAmountDue += repaymentSummary.totalRepaymentDue;
      totalAmountPaid += repaymentSummary.totalPaid;
      outstandingBalance += repaymentSummary.remainingBalance;
      upcomingPaymentsCount += scheduleSummary.pendingCount + scheduleSummary.partiallyPaidCount;
      overduePaymentsCount += scheduleSummary.overdueCount;

      paymentStatusDistribution.Paid += scheduleSummary.paidCount;
      paymentStatusDistribution['Partially Paid'] += scheduleSummary.partiallyPaidCount;
      paymentStatusDistribution.Pending += scheduleSummary.pendingCount;
      paymentStatusDistribution.Overdue += scheduleSummary.overdueCount;

      paidVsOutstandingByLoan.push({
        id: loanDoc._id,
        lenderName: loanDoc.lenderName,
        totalDue: repaymentSummary.totalRepaymentDue,
        totalPaid: repaymentSummary.totalPaid,
        remainingBalance: repaymentSummary.remainingBalance,
        progressPercentage: repaymentSummary.progressPercentage,
      });

      schedule.forEach((item) => {
        if (item.status === 'Overdue') {
          overdueInstallments.push({
            loanId: loanDoc._id,
            lenderName: loanDoc.lenderName,
            ...item,
          });
        } else if (item.status === 'Pending' || item.status === 'Partially Paid') {
          upcomingInstallments.push({
            loanId: loanDoc._id,
            lenderName: loanDoc.lenderName,
            ...item,
          });
        }
      });
    });

    // Monthly actual payment trends (chronological)
    const monthlyTrendMap = new Map();
    [...allRepayments].reverse().forEach((rep) => {
      const dt = new Date(rep.paymentDate);
      const label = Number.isNaN(dt.getTime())
        ? 'Unknown'
        : dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      monthlyTrendMap.set(label, round2((monthlyTrendMap.get(label) || 0) + rep.amount));
    });

    const monthlyPaymentTrends = Array.from(monthlyTrendMap.entries()).map(
      ([label, amountPaid]) => ({ label, amountPaid })
    );

    // Filter repayment list for table display
    let filteredRepayments = allRepayments;
    if (loanId) {
      filteredRepayments = filteredRepayments.filter((rep) => {
        const id = rep.loan?._id ? rep.loan._id.toString() : rep.loan?.toString();
        return id === loanId;
      });
    }
    if (paymentMethod) {
      filteredRepayments = filteredRepayments.filter(
        (rep) => rep.paymentMethod === paymentMethod
      );
    }
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      filteredRepayments = filteredRepayments.filter((rep) => {
        const lender = (rep.loan?.lenderName || '').toLowerCase();
        const ref = (rep.transactionReference || '').toLowerCase();
        const notes = (rep.notes || '').toLowerCase();
        return lender.includes(term) || ref.includes(term) || notes.includes(term);
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalAmountDue: round2(totalAmountDue),
          totalAmountPaid: round2(totalAmountPaid),
          outstandingBalance: round2(outstandingBalance),
          upcomingPaymentsCount,
          overduePaymentsCount,
          overallProgressPercentage:
            totalAmountDue > 0
              ? round2(Math.min(100, (totalAmountPaid / totalAmountDue) * 100))
              : 0,
        },
        charts: {
          monthlyPaymentTrends,
          paidVsOutstandingByLoan: paidVsOutstandingByLoan.slice(0, 6),
          paymentStatusDistribution,
        },
        upcomingInstallments: upcomingInstallments
          .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
          .slice(0, 8),
        overdueInstallments: overdueInstallments
          .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
          .slice(0, 8),
        repayments: filteredRepayments,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/repayments/:id
 * Deletes a repayment record belonging to the authenticated user and updates loan balance atomically.
 */
const deleteRepayment = async (req, res, next) => {
  try {
    const repayment = await Repayment.findById(req.params.id);

    if (!repayment) {
      return res.status(404).json({
        success: false,
        message: 'Repayment record not found.',
      });
    }

    if (repayment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this repayment.',
      });
    }

    const result = await runWithOptionalTransaction(async (session) => {
      const delQuery = Repayment.deleteOne({
        _id: repayment._id,
        user: req.user._id,
      });
      if (session) delQuery.session(session);
      await delQuery;

      const loanQuery = Loan.findOne({ _id: repayment.loan, user: req.user._id });
      if (session) loanQuery.session(session);
      const loan = await loanQuery;

      if (!loan) return { repaymentSummary: null };

      const remainingQuery = Repayment.find({
        loan: loan._id,
        user: req.user._id,
      }).sort({ paymentDate: 1, createdAt: 1 });
      if (session) remainingQuery.session(session);
      const remainingRepayments = await remainingQuery;

      const calc = calculateLoanMetrics(loan);
      const newTotalPaid = round2(
        remainingRepayments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
      );
      const newLastPaymentDate =
        remainingRepayments.length > 0
          ? remainingRepayments[remainingRepayments.length - 1].paymentDate
          : null;

      let nextStatus = loan.repaymentStatus;
      if (loan.repaymentStatus === 'completed' && newTotalPaid < calc.totalRepayment - 0.01) {
        nextStatus = 'active';
      }

      loan.totalPaid = newTotalPaid;
      loan.lastPaymentDate = newLastPaymentDate;
      loan.repaymentStatus = nextStatus;

      if (session) {
        await loan.save({ session });
      } else {
        await loan.save();
      }

      const { repaymentSummary, scheduleSummary } = buildRepaymentScheduleAndSummary(
        loan,
        remainingRepayments
      );
      return { repaymentSummary, scheduleSummary };
    });

    return res.status(200).json({
      success: true,
      message: 'Repayment deleted and loan balance updated.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRepayment,
  getLoanRepayments,
  getAllRepayments,
  deleteRepayment,
};
