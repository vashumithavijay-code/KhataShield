const VALID_STRATEGIES = ['avalanche', 'snowball'];

const validateFinancialProfileInput = (body = {}) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];

  const monthlyIncome = Number(safeBody.monthlyIncome);
  if (
    safeBody.monthlyIncome === undefined ||
    safeBody.monthlyIncome === null ||
    safeBody.monthlyIncome === '' ||
    !Number.isFinite(monthlyIncome) ||
    monthlyIncome <= 0 ||
    monthlyIncome > 1000000000
  ) {
    errors.push({
      field: 'monthlyIncome',
      message: 'Monthly gross income must be greater than 0.',
    });
  }

  if (
    safeBody.monthlyExpenses !== undefined &&
    safeBody.monthlyExpenses !== null &&
    safeBody.monthlyExpenses !== ''
  ) {
    const expenses = Number(safeBody.monthlyExpenses);
    if (!Number.isFinite(expenses) || expenses < 0 || expenses > 1000000000) {
      errors.push({
        field: 'monthlyExpenses',
        message: 'Monthly expenses must be 0 or greater.',
      });
    }
  }

  if (
    safeBody.savingsGoal !== undefined &&
    safeBody.savingsGoal !== null &&
    safeBody.savingsGoal !== ''
  ) {
    const savingsGoal = Number(safeBody.savingsGoal);
    if (!Number.isFinite(savingsGoal) || savingsGoal < 0 || savingsGoal > 1000000000) {
      errors.push({
        field: 'savingsGoal',
        message: 'Savings goal must be 0 or greater.',
      });
    }
  }

  if (
    safeBody.extraDebtBudget !== undefined &&
    safeBody.extraDebtBudget !== null &&
    safeBody.extraDebtBudget !== ''
  ) {
    const extraDebtBudget = Number(safeBody.extraDebtBudget);
    if (
      !Number.isFinite(extraDebtBudget) ||
      extraDebtBudget < 0 ||
      extraDebtBudget > 1000000000
    ) {
      errors.push({
        field: 'extraDebtBudget',
        message: 'Extra debt budget must be 0 or greater.',
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

const validateDebtPlanInput = (body = {}) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];

  if (
    safeBody.extraMonthlyBudget !== undefined &&
    safeBody.extraMonthlyBudget !== null &&
    safeBody.extraMonthlyBudget !== ''
  ) {
    const extra = Number(safeBody.extraMonthlyBudget);
    if (!Number.isFinite(extra) || extra < 0 || extra > 1000000000) {
      errors.push({
        field: 'extraMonthlyBudget',
        message: 'Additional monthly repayment budget must be 0 or greater.',
      });
    }
  }

  if (safeBody.strategy !== undefined && !VALID_STRATEGIES.includes(safeBody.strategy)) {
    errors.push({
      field: 'strategy',
      message: 'Strategy must be avalanche or snowball.',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

module.exports = {
  validateFinancialProfileInput,
  validateDebtPlanInput,
  VALID_STRATEGIES,
};
