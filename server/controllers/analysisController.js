const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const { calculateLoanMetrics, round2 } = require('../services/loanCalculatorService');
const { assessLoanRisk } = require('../services/riskAssessmentService');
const { buildRepaymentScheduleAndSummary } = require('../services/repaymentService');
const { validateLoanInput } = require('../validators/loanValidator');
const { findOwnedLoanOrFail } = require('./loanController');

/**
 * GET /api/analysis/dashboard
 * Computes real-time financial dashboard analytics from the logged-in user's MongoDB loans and repayments.
 */
const getDashboardAnalytics = async (req, res, next) => {
  try {
    const [loans, repayments] = await Promise.all([
      Loan.find({ user: req.user._id }).sort({ createdAt: -1 }),
      Repayment.find({ user: req.user._id }).sort({ paymentDate: 1, createdAt: 1 }),
    ]);

    const repaymentsByLoan = new Map();
    repayments.forEach((rep) => {
      const key = rep.loan.toString();
      const list = repaymentsByLoan.get(key) || [];
      list.push(rep);
      repaymentsByLoan.set(key, list);
    });

    let totalBorrowed = 0;
    let totalRepayment = 0;
    let totalInterest = 0;
    let totalAdditionalCharges = 0;
    let totalPaid = 0;
    let outstandingBalance = 0;
    let upcomingPaymentsCount = 0;
    let overduePaymentsCount = 0;
    let activeLoansCount = 0;
    let completedLoansCount = 0;
    let overdueLoansCount = 0;
    let highRiskLoansCount = 0;
    let totalRiskScore = 0;

    const riskDistribution = {
      Low: 0,
      Moderate: 0,
      High: 0,
      Critical: 0,
    };

    const statusDistribution = {
      active: 0,
      completed: 0,
      overdue: 0,
      defaulted: 0,
    };

    const paymentStatusDistribution = {
      Paid: 0,
      'Partially Paid': 0,
      Pending: 0,
      Overdue: 0,
    };

    const analyzedLoans = loans.map((loanDoc) => {
      const loan = loanDoc.toObject();
      const loanReps = repaymentsByLoan.get(loan._id.toString()) || [];
      const { calculation, repaymentSummary, scheduleSummary } =
        buildRepaymentScheduleAndSummary(loan, loanReps);
      const riskAssessment = assessLoanRisk(loan, calculation);

      totalBorrowed += calculation.principalAmount;
      totalRepayment += calculation.totalRepayment;
      totalInterest += calculation.totalInterest;
      totalAdditionalCharges += calculation.additionalCharges;
      totalPaid += repaymentSummary.totalPaid;
      outstandingBalance += repaymentSummary.remainingBalance;
      upcomingPaymentsCount += scheduleSummary.pendingCount + scheduleSummary.partiallyPaidCount;
      overduePaymentsCount += scheduleSummary.overdueCount;
      totalRiskScore += riskAssessment.riskScore;

      paymentStatusDistribution.Paid += scheduleSummary.paidCount;
      paymentStatusDistribution['Partially Paid'] += scheduleSummary.partiallyPaidCount;
      paymentStatusDistribution.Pending += scheduleSummary.pendingCount;
      paymentStatusDistribution.Overdue += scheduleSummary.overdueCount;

      if (loan.repaymentStatus === 'active') activeLoansCount += 1;
      if (loan.repaymentStatus === 'completed') completedLoansCount += 1;
      if (loan.repaymentStatus === 'overdue' || loan.repaymentStatus === 'defaulted') {
        overdueLoansCount += 1;
      }

      if (statusDistribution[loan.repaymentStatus] !== undefined) {
        statusDistribution[loan.repaymentStatus] += 1;
      }

      if (riskDistribution[riskAssessment.riskCategory] !== undefined) {
        riskDistribution[riskAssessment.riskCategory] += 1;
      }

      if (
        riskAssessment.riskCategory === 'High' ||
        riskAssessment.riskCategory === 'Critical'
      ) {
        highRiskLoansCount += 1;
      }

      return {
        ...loan,
        calculation,
        riskAssessment,
        repaymentSummary,
        scheduleSummary,
      };
    });

    const totalLoans = analyzedLoans.length;
    const averageRiskScore = totalLoans > 0 ? round2(totalRiskScore / totalLoans) : 0;

    // Monthly actual recorded payments trend
    const monthlyTrendMap = new Map();
    repayments.forEach((rep) => {
      const dt = new Date(rep.paymentDate);
      const label = Number.isNaN(dt.getTime())
        ? 'Unknown'
        : dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      monthlyTrendMap.set(label, round2((monthlyTrendMap.get(label) || 0) + rep.amount));
    });
    const monthlyPaymentTrends = Array.from(monthlyTrendMap.entries()).map(
      ([label, amountPaid]) => ({ label, amountPaid })
    );

    const recentLoans = analyzedLoans.slice(0, 5).map((item) => ({
      id: item._id,
      lenderName: item.lenderName,
      principalAmount: item.calculation.principalAmount,
      totalInterest: item.calculation.totalInterest,
      totalRepayment: item.calculation.totalRepayment,
      totalPaid: item.repaymentSummary.totalPaid,
      remainingBalance: item.repaymentSummary.remainingBalance,
      progressPercentage: item.repaymentSummary.progressPercentage,
      effectiveAnnualRate: item.calculation.allInEffectiveAnnualRate,
      repaymentFrequency: item.repaymentFrequency,
      repaymentStatus: item.repaymentStatus,
      loanDate: item.loanDate,
      riskScore: item.riskAssessment.riskScore,
      riskCategory: item.riskAssessment.riskCategory,
    }));

    const loanCostComparison = analyzedLoans.slice(0, 6).map((item) => ({
      id: item._id,
      lenderName: item.lenderName,
      principalAmount: item.calculation.principalAmount,
      totalInterest: item.calculation.totalInterest,
      additionalCharges: item.calculation.additionalCharges,
      totalRepayment: item.calculation.totalRepayment,
      totalPaid: item.repaymentSummary.totalPaid,
      remainingBalance: item.repaymentSummary.remainingBalance,
    }));

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalLoans,
          totalBorrowed: round2(totalBorrowed),
          totalRepayment: round2(totalRepayment),
          totalInterest: round2(totalInterest),
          totalAdditionalCharges: round2(totalAdditionalCharges),
          totalPaid: round2(totalPaid),
          outstandingBalance: round2(outstandingBalance),
          upcomingPaymentsCount,
          overduePaymentsCount,
          activeLoansCount,
          completedLoansCount,
          overdueLoansCount,
          highRiskLoansCount,
          averageRiskScore,
        },
        charts: {
          riskDistribution,
          statusDistribution,
          loanCostComparison,
          monthlyPaymentTrends,
          paymentStatusDistribution,
        },
        recentLoans,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/analysis/loan/:id
 * Returns detailed financial calculations, risk assessment, repayment summary, and schedule for an owned loan.
 */
const getLoanAnalysis = async (req, res, next) => {
  try {
    const loan = await findOwnedLoanOrFail(req.params.id, req.user._id, res);
    if (!loan) return undefined;

    const repayments = await Repayment.find({
      loan: loan._id,
      user: req.user._id,
    }).sort({ paymentDate: 1, createdAt: 1 });

    const loanObj = loan.toObject();
    const { calculation, repaymentSummary, schedule, scheduleSummary } =
      buildRepaymentScheduleAndSummary(loanObj, repayments);
    const riskAssessment = assessLoanRisk(loanObj, calculation);

    return res.status(200).json({
      success: true,
      data: {
        loan: loanObj,
        calculation,
        riskAssessment,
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
 * POST /api/analysis/calculate
 * Calculates borrowing cost and risk preview from submitted inputs without saving to MongoDB.
 */
const previewLoanCalculation = async (req, res, next) => {
  try {
    const previewInput = {
      lenderName: req.body?.lenderName || 'Preview Lender',
      loanDate: req.body?.loanDate || new Date().toISOString(),
      ...req.body,
    };

    const { isValid, errors } = validateLoanInput(previewInput, false);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const calculation = calculateLoanMetrics(previewInput);
    const riskAssessment = assessLoanRisk(previewInput, calculation);

    return res.status(200).json({
      success: true,
      data: {
        calculation,
        riskAssessment,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardAnalytics,
  getLoanAnalysis,
  previewLoanCalculation,
};
