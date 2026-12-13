const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const User = require('../models/User');
const { evaluateFinancialHealth } = require('../services/financialHealthService');
const { simulateDebtFreePlan } = require('../services/debtPlannerService');
const { generateNotificationsForUser } = require('../services/notificationService');
const {
  validateFinancialProfileInput,
  validateDebtPlanInput,
} = require('../validators/financialHealthValidator');

/**
 * Helper to fetch the authenticated user's loans and repayments cleanly.
 */
const fetchUserFinancialContext = async (userId) => {
  const [user, loans, repayments] = await Promise.all([
    User.findById(userId).select('-password'),
    Loan.find({ user: userId }).sort({ createdAt: -1 }),
    Repayment.find({ user: userId }).sort({ paymentDate: 1, createdAt: 1 }),
  ]);

  return { user, loans, repayments };
};

/**
 * GET /api/financial-health/overview
 * Returns complete Debt Overview, DTI Analysis, Financial Health Score, Recommendations, and baseline Debt Plan.
 */
const getFinancialHealthOverview = async (req, res, next) => {
  try {
    const { user, loans, repayments } = await fetchUserFinancialContext(req.user._id);
    const evaluation = evaluateFinancialHealth(user, loans, repayments);
    const defaultPlan = simulateDebtFreePlan(evaluation.activeOutstandingLoans, {
      extraMonthlyBudget: user?.extraDebtBudget || 0,
      strategy: 'avalanche',
    });

    return res.status(200).json({
      success: true,
      data: {
        profile: {
          monthlyIncome: user?.monthlyIncome ?? null,
          monthlyExpenses: user?.monthlyExpenses ?? null,
          savingsGoal: user?.savingsGoal ?? null,
          extraDebtBudget: user?.extraDebtBudget ?? 0,
        },
        ...evaluation,
        debtFreePreview: defaultPlan.selectedPlan,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/financial-health/score
 * Returns the explainable Financial Health Score and DTI analysis.
 */
const getFinancialHealthScore = async (req, res, next) => {
  try {
    const { user, loans, repayments } = await fetchUserFinancialContext(req.user._id);
    const evaluation = evaluateFinancialHealth(user, loans, repayments);

    return res.status(200).json({
      success: true,
      data: {
        healthScore: evaluation.healthScore,
        dtiAnalysis: evaluation.dtiAnalysis,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/financial-health/profile
 * Validates and updates monthly income and optional financial preferences for the authenticated user.
 */
const updateFinancialProfile = async (req, res, next) => {
  try {
    const { isValid, errors } = validateFinancialProfileInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const updates = {
      monthlyIncome: Number(req.body.monthlyIncome),
    };

    if (req.body.monthlyExpenses !== undefined) {
      updates.monthlyExpenses =
        req.body.monthlyExpenses === '' || req.body.monthlyExpenses === null
          ? null
          : Number(req.body.monthlyExpenses);
    }

    if (req.body.savingsGoal !== undefined) {
      updates.savingsGoal =
        req.body.savingsGoal === '' || req.body.savingsGoal === null
          ? null
          : Number(req.body.savingsGoal);
    }

    if (req.body.extraDebtBudget !== undefined) {
      updates.extraDebtBudget =
        req.body.extraDebtBudget === '' || req.body.extraDebtBudget === null
          ? 0
          : Number(req.body.extraDebtBudget);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).select('-password');

    const [loans, repayments] = await Promise.all([
      Loan.find({ user: req.user._id }).sort({ createdAt: -1 }),
      Repayment.find({ user: req.user._id }).sort({ paymentDate: 1, createdAt: 1 }),
    ]);

    const evaluation = evaluateFinancialHealth(updatedUser, loans, repayments);

    await generateNotificationsForUser(req.user._id).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Financial profile updated successfully.',
      data: {
        profile: {
          monthlyIncome: updatedUser.monthlyIncome,
          monthlyExpenses: updatedUser.monthlyExpenses,
          savingsGoal: updatedUser.savingsGoal,
          extraDebtBudget: updatedUser.extraDebtBudget,
        },
        ...evaluation,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/financial-health/recommendations
 * Returns smart data-driven financial recommendations.
 */
const getFinancialRecommendations = async (req, res, next) => {
  try {
    const { user, loans, repayments } = await fetchUserFinancialContext(req.user._id);
    const evaluation = evaluateFinancialHealth(user, loans, repayments);

    return res.status(200).json({
      success: true,
      data: {
        recommendations: evaluation.recommendations,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/financial-health/debt-plan
 * Simulates Avalanche vs. Snowball debt-free payoff plans without modifying actual loan records.
 */
const generateDebtPlan = async (req, res, next) => {
  try {
    const { isValid, errors } = validateDebtPlanInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const { user, loans, repayments } = await fetchUserFinancialContext(req.user._id);
    const evaluation = evaluateFinancialHealth(user, loans, repayments);

    const extraMonthlyBudget =
      req.body.extraMonthlyBudget !== undefined && req.body.extraMonthlyBudget !== ''
        ? Number(req.body.extraMonthlyBudget)
        : user?.extraDebtBudget || 0;

    const strategy = req.body.strategy || 'avalanche';

    const planResult = simulateDebtFreePlan(evaluation.activeOutstandingLoans, {
      extraMonthlyBudget,
      strategy,
    });

    return res.status(200).json({
      success: true,
      data: {
        activeLoans: evaluation.activeOutstandingLoans,
        ...planResult,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getFinancialHealthOverview,
  getFinancialHealthScore,
  updateFinancialProfile,
  getFinancialRecommendations,
  generateDebtPlan,
};
