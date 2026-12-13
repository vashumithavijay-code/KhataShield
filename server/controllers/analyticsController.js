const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const {
  validateAnalyticsRange,
  validateForecastParams,
} = require('../validators/analyticsValidator');
const {
  buildAnalyticsOverview,
  buildBorrowingTrends,
  buildRepaymentTrends,
  buildLoanComparison,
  buildFinancialForecast,
  buildAnalyticsInsights,
} = require('../services/analyticsService');

const fetchUserLoansAndRepayments = async (userId) => {
  const [loans, repayments] = await Promise.all([
    Loan.find({ user: userId }).sort({ createdAt: -1 }),
    Repayment.find({ user: userId }).sort({ paymentDate: 1, createdAt: 1 }),
  ]);
  return { loans, repayments };
};

/**
 * GET /api/analytics/overview?range=all
 */
const getAnalyticsOverview = async (req, res, next) => {
  try {
    const { isValid, range, error } = validateAnalyticsRange(req.query.range);
    if (!isValid) {
      return res.status(400).json({ success: false, message: error });
    }

    const { loans, repayments } = await fetchUserLoansAndRepayments(req.user._id);
    const data = buildAnalyticsOverview(loans, repayments, range);

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/analytics/borrowing-trends?range=all
 */
const getBorrowingTrends = async (req, res, next) => {
  try {
    const { isValid, range, error } = validateAnalyticsRange(req.query.range);
    if (!isValid) {
      return res.status(400).json({ success: false, message: error });
    }

    const { loans, repayments } = await fetchUserLoansAndRepayments(req.user._id);
    const data = buildBorrowingTrends(loans, repayments, range);

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/analytics/repayment-trends?range=all
 */
const getRepaymentTrends = async (req, res, next) => {
  try {
    const { isValid, range, error } = validateAnalyticsRange(req.query.range);
    if (!isValid) {
      return res.status(400).json({ success: false, message: error });
    }

    const [, repayments] = await Promise.all([
      Promise.resolve(),
      Repayment.find({ user: req.user._id }).sort({ paymentDate: 1, createdAt: 1 }),
    ]);
    const data = buildRepaymentTrends(repayments, range);

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/analytics/loan-comparison?range=all
 */
const getLoanComparison = async (req, res, next) => {
  try {
    const { isValid, range, error } = validateAnalyticsRange(req.query.range);
    if (!isValid) {
      return res.status(400).json({ success: false, message: error });
    }

    const { loans, repayments } = await fetchUserLoansAndRepayments(req.user._id);
    const data = buildLoanComparison(loans, repayments, range);

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/analytics/forecast?extraMonthlyBudget=1000
 */
const getFinancialForecast = async (req, res, next) => {
  try {
    const { isValid, extraMonthlyBudget, error } = validateForecastParams(req.query);
    if (!isValid) {
      return res.status(400).json({ success: false, message: error });
    }

    const { loans, repayments } = await fetchUserLoansAndRepayments(req.user._id);
    const data = buildFinancialForecast(loans, repayments, extraMonthlyBudget);

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/analytics/insights
 */
const getAnalyticsInsights = async (req, res, next) => {
  try {
    const { loans, repayments } = await fetchUserLoansAndRepayments(req.user._id);
    const insights = buildAnalyticsInsights(loans, repayments);

    return res.status(200).json({
      success: true,
      data: { insights },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAnalyticsOverview,
  getBorrowingTrends,
  getRepaymentTrends,
  getLoanComparison,
  getFinancialForecast,
  getAnalyticsInsights,
};
