const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const User = require('../models/User');
const ReportHistory = require('../models/ReportHistory');
const { validateReportParams } = require('../validators/reportValidator');
const { sanitizeFileName } = require('../utils/reportSanitizer');
const { findOwnedLoanOrFail } = require('./loanController');
const { assessLoanRisk } = require('../services/riskAssessmentService');
const { buildRepaymentScheduleAndSummary } = require('../services/repaymentService');
const { evaluateFinancialHealth } = require('../services/financialHealthService');
const { simulateDebtFreePlan } = require('../services/debtPlannerService');
const {
  RANGE_LABELS,
  resolveDateRangeCutoff,
  buildAnalyticsOverview,
  buildLoanComparison,
  buildAnalyticsInsights,
} = require('../services/analyticsService');
const {
  generateLoanStatementPdf,
  generateRepaymentHistoryPdf,
  generateFinancialHealthPdf,
  generateAnalyticsPdf,
  generateCompleteFinancialPdf,
} = require('../services/pdfReportService');
const { generateCompleteFinancialExcel } = require('../services/excelReportService');

const sendBinaryReport = (res, buffer, contentType, fileName) => {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  res.setHeader('Content-Length', buffer.length);
  return res.status(200).send(buffer);
};

const recordReportMetadata = async ({
  userId,
  loanId = null,
  reportName,
  reportType,
  format,
  dateRange = 'all',
  fileName,
}) => {
  await ReportHistory.create({
    user: userId,
    loan: loanId,
    reportName,
    reportType,
    format,
    dateRange,
    fileName,
    generatedAt: new Date(),
  });
};

const fetchReportContext = async (userId) => {
  const [user, loans, repayments] = await Promise.all([
    User.findById(userId).select('-password'),
    Loan.find({ user: userId }).sort({ createdAt: -1 }),
    Repayment.find({ user: userId })
      .populate('loan', 'lenderName principalAmount repaymentStatus')
      .sort({ paymentDate: -1, createdAt: -1 }),
  ]);

  return { user, loans, repayments };
};

/**
 * GET /api/reports/loans/:loanId/pdf
 */
const downloadLoanStatementPdf = async (req, res, next) => {
  try {
    const check = validateReportParams({ loanId: req.params.loanId });
    if (!check.isValid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const loan = await findOwnedLoanOrFail(req.params.loanId, req.user._id, res);
    if (!loan) return undefined;

    const [user, repayments] = await Promise.all([
      User.findById(req.user._id).select('-password'),
      Repayment.find({ loan: loan._id, user: req.user._id }).sort({
        paymentDate: 1,
        createdAt: 1,
      }),
    ]);

    const loanObj = loan.toObject();
    const { calculation, repaymentSummary, schedule } = buildRepaymentScheduleAndSummary(
      loanObj,
      repayments
    );
    const riskAssessment = assessLoanRisk(loanObj, calculation);

    const buffer = await generateLoanStatementPdf({
      user,
      loan: loanObj,
      calculation,
      riskAssessment,
      repaymentSummary,
      schedule,
      repayments: [...repayments].reverse(),
    });

    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = sanitizeFileName(
      `khatashield-loan-statement-${loanObj.lenderName}-${dateStamp}`,
      'pdf'
    );

    await recordReportMetadata({
      userId: req.user._id,
      loanId: loan._id,
      reportName: `Loan Statement: ${loanObj.lenderName}`,
      reportType: 'loan_statement',
      format: 'PDF',
      dateRange: 'all',
      fileName,
    });

    return sendBinaryReport(res, buffer, 'application/pdf', fileName);
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/reports/repayments/pdf?range=all&loanId=
 */
const downloadRepaymentHistoryPdf = async (req, res, next) => {
  try {
    const check = validateReportParams({
      loanId: req.query.loanId,
      range: req.query.range,
    });
    if (!check.isValid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const { user, loans, repayments } = await fetchReportContext(req.user._id);

    let scopedLoans = loans;
    let scopedRepayments = repayments;
    let loanRef = null;

    if (req.query.loanId) {
      const owned = await findOwnedLoanOrFail(req.query.loanId, req.user._id, res);
      if (!owned) return undefined;
      loanRef = owned._id;
      scopedLoans = loans.filter((l) => l._id.toString() === owned._id.toString());
      scopedRepayments = repayments.filter((r) => {
        const id = r.loan?._id ? r.loan._id.toString() : r.loan?.toString();
        return id === owned._id.toString();
      });
    }

    const cutoff = resolveDateRangeCutoff(check.range);
    const rangeRepayments = cutoff
      ? scopedRepayments.filter((r) => new Date(r.paymentDate) >= cutoff)
      : scopedRepayments;

    const repsByLoan = new Map();
    scopedRepayments.forEach((rep) => {
      const id = rep.loan?._id ? rep.loan._id.toString() : rep.loan?.toString();
      if (!id) return;
      const list = repsByLoan.get(id) || [];
      list.push(rep);
      repsByLoan.set(id, list);
    });

    let totalAmountDue = 0;
    let totalAmountPaid = 0;
    let outstandingBalance = 0;
    let totalInstallments = 0;
    let paidCount = 0;
    let partiallyPaidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    const loanSchedulesSummary = scopedLoans.map((loanDoc) => {
      const loanReps = [...(repsByLoan.get(loanDoc._id.toString()) || [])].reverse();
      const { repaymentSummary, scheduleSummary } = buildRepaymentScheduleAndSummary(
        loanDoc,
        loanReps
      );

      totalAmountDue += repaymentSummary.totalRepaymentDue;
      totalAmountPaid += repaymentSummary.totalPaid;
      outstandingBalance += repaymentSummary.remainingBalance;
      totalInstallments += scheduleSummary.totalInstallments;
      paidCount += scheduleSummary.paidCount;
      partiallyPaidCount += scheduleSummary.partiallyPaidCount;
      pendingCount += scheduleSummary.pendingCount;
      overdueCount += scheduleSummary.overdueCount;

      return {
        lenderName: loanDoc.lenderName,
        totalDue: repaymentSummary.totalRepaymentDue,
        totalPaid: repaymentSummary.totalPaid,
        remainingBalance: repaymentSummary.remainingBalance,
        progressPercentage: repaymentSummary.progressPercentage,
      };
    });

    const buffer = await generateRepaymentHistoryPdf({
      user,
      overview: {
        totalAmountDue,
        totalAmountPaid,
        outstandingBalance,
        totalInstallments,
        paidCount,
        partiallyPaidCount,
        pendingCount,
        overdueCount,
      },
      repayments: rangeRepayments,
      loanSchedulesSummary,
      rangeLabel: RANGE_LABELS[check.range] || 'All Time',
    });

    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = sanitizeFileName(`khatashield-repayment-history-${dateStamp}`, 'pdf');

    await recordReportMetadata({
      userId: req.user._id,
      loanId: loanRef,
      reportName: `Repayment History (${RANGE_LABELS[check.range] || 'All Time'})`,
      reportType: 'repayment_history',
      format: 'PDF',
      dateRange: check.range,
      fileName,
    });

    return sendBinaryReport(res, buffer, 'application/pdf', fileName);
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/reports/financial-health/pdf
 */
const downloadFinancialHealthPdf = async (req, res, next) => {
  try {
    const { user, loans, repayments } = await fetchReportContext(req.user._id);
    const chronologicalReps = [...repayments].reverse();
    const evaluation = evaluateFinancialHealth(user, loans, chronologicalReps);
    const debtPlan = simulateDebtFreePlan(evaluation.activeOutstandingLoans, {
      extraMonthlyBudget: user?.extraDebtBudget || 0,
      strategy: 'avalanche',
    });

    const buffer = await generateFinancialHealthPdf({
      user,
      evaluation,
      debtPlan,
    });

    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = sanitizeFileName(`khatashield-financial-health-${dateStamp}`, 'pdf');

    await recordReportMetadata({
      userId: req.user._id,
      reportName: 'Financial Health Report',
      reportType: 'financial_health',
      format: 'PDF',
      dateRange: 'all',
      fileName,
    });

    return sendBinaryReport(res, buffer, 'application/pdf', fileName);
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/reports/analytics/pdf?range=all
 */
const downloadAnalyticsPdf = async (req, res, next) => {
  try {
    const check = validateReportParams({ range: req.query.range });
    if (!check.isValid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const { user, loans, repayments } = await fetchReportContext(req.user._id);
    const chronologicalReps = [...repayments].reverse();

    const overview = buildAnalyticsOverview(loans, chronologicalReps, check.range);
    const comparison = buildLoanComparison(loans, chronologicalReps, check.range);
    const insights = buildAnalyticsInsights(loans, chronologicalReps);

    const buffer = await generateAnalyticsPdf({
      user,
      overview,
      comparison,
      insights,
    });

    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = sanitizeFileName(`khatashield-analytics-${check.range}-${dateStamp}`, 'pdf');

    await recordReportMetadata({
      userId: req.user._id,
      reportName: `Analytics Report (${RANGE_LABELS[check.range] || 'All Time'})`,
      reportType: 'analytics',
      format: 'PDF',
      dateRange: check.range,
      fileName,
    });

    return sendBinaryReport(res, buffer, 'application/pdf', fileName);
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/reports/complete/pdf?range=all
 */
const downloadCompleteFinancialPdf = async (req, res, next) => {
  try {
    const check = validateReportParams({ range: req.query.range });
    if (!check.isValid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const { user, loans, repayments } = await fetchReportContext(req.user._id);
    const chronologicalReps = [...repayments].reverse();

    const overview = buildAnalyticsOverview(loans, chronologicalReps, check.range);
    const evaluation = evaluateFinancialHealth(user, loans, chronologicalReps);
    const comparison = buildLoanComparison(loans, chronologicalReps, check.range);
    const insights = buildAnalyticsInsights(loans, chronologicalReps);
    const debtPlan = simulateDebtFreePlan(evaluation.activeOutstandingLoans, {
      extraMonthlyBudget: user?.extraDebtBudget || 0,
      strategy: 'avalanche',
    });

    const buffer = await generateCompleteFinancialPdf({
      user,
      overview,
      evaluation,
      comparison,
      repayments,
      debtPlan,
      insights,
    });

    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = sanitizeFileName(`khatashield-complete-report-${dateStamp}`, 'pdf');

    await recordReportMetadata({
      userId: req.user._id,
      reportName: `Complete Financial Report (${RANGE_LABELS[check.range] || 'All Time'})`,
      reportType: 'complete_financial',
      format: 'PDF',
      dateRange: check.range,
      fileName,
    });

    return sendBinaryReport(res, buffer, 'application/pdf', fileName);
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/reports/complete/excel?range=all
 */
const downloadCompleteFinancialExcel = async (req, res, next) => {
  try {
    const check = validateReportParams({ range: req.query.range });
    if (!check.isValid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const { user, loans, repayments } = await fetchReportContext(req.user._id);
    const cutoff = resolveDateRangeCutoff(check.range);
    const scopedLoans = cutoff
      ? loans.filter((l) => new Date(l.loanDate) >= cutoff)
      : loans;
    const scopedRepayments = cutoff
      ? repayments.filter((r) => new Date(r.paymentDate) >= cutoff)
      : repayments;

    const repsByLoan = new Map();
    repayments.forEach((rep) => {
      const id = rep.loan?._id ? rep.loan._id.toString() : rep.loan?.toString();
      if (!id) return;
      const list = repsByLoan.get(id) || [];
      list.push(rep);
      repsByLoan.set(id, list);
    });

    const loansWithDetails = scopedLoans.map((loanDoc) => {
      const loanObj = loanDoc.toObject();
      const loanReps = [...(repsByLoan.get(loanObj._id.toString()) || [])].reverse();
      const { calculation, repaymentSummary, schedule } =
        buildRepaymentScheduleAndSummary(loanObj, loanReps);

      return {
        loan: loanObj,
        calculation,
        repaymentSummary,
        schedule,
        isCompleted:
          loanObj.repaymentStatus === 'completed' ||
          repaymentSummary.remainingBalance <= 0.01,
      };
    });

    const chronologicalReps = [...repayments].reverse();
    const evaluation = evaluateFinancialHealth(user, loans, chronologicalReps);

    const buffer = await generateCompleteFinancialExcel({
      loansWithDetails,
      repayments: scopedRepayments,
      evaluation,
    });

    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = sanitizeFileName(`khatashield-workbook-${check.range}-${dateStamp}`, 'xlsx');

    await recordReportMetadata({
      userId: req.user._id,
      reportName: `Complete Excel Workbook (${RANGE_LABELS[check.range] || 'All Time'})`,
      reportType: 'complete_excel',
      format: 'Excel',
      dateRange: check.range,
      fileName,
    });

    return sendBinaryReport(
      res,
      buffer,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      fileName
    );
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/reports/history
 */
const getReportHistory = async (req, res, next) => {
  try {
    const history = await ReportHistory.find({ user: req.user._id })
      .populate('loan', 'lenderName')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      data: { history },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/reports/history/:id
 */
const deleteReportHistoryItem = async (req, res, next) => {
  try {
    const item = await ReportHistory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Report history item not found.' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this report record.',
      });
    }

    await ReportHistory.deleteOne({ _id: item._id, user: req.user._id });

    return res.status(200).json({
      success: true,
      message: 'Report history record removed.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  downloadLoanStatementPdf,
  downloadRepaymentHistoryPdf,
  downloadFinancialHealthPdf,
  downloadAnalyticsPdf,
  downloadCompleteFinancialPdf,
  downloadCompleteFinancialExcel,
  getReportHistory,
  deleteReportHistoryItem,
};
