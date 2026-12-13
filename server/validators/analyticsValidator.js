const VALID_DATE_RANGES = ['30d', '3m', '6m', '12m', 'all'];

const validateAnalyticsRange = (rangeParam) => {
  const range = rangeParam === undefined || rangeParam === '' ? 'all' : String(rangeParam).trim();

  if (!VALID_DATE_RANGES.includes(range)) {
    return {
      isValid: false,
      range: 'all',
      error: `Invalid date range "${range}". Supported values: ${VALID_DATE_RANGES.join(', ')}.`,
    };
  }

  return {
    isValid: true,
    range,
    error: null,
  };
};

const validateForecastParams = (query = {}) => {
  if (
    query.extraMonthlyBudget !== undefined &&
    query.extraMonthlyBudget !== ''
  ) {
    const val = Number(query.extraMonthlyBudget);
    if (!Number.isFinite(val) || val < 0 || val > 1000000000) {
      return {
        isValid: false,
        extraMonthlyBudget: 0,
        error: 'extraMonthlyBudget must be a number of 0 or greater.',
      };
    }
    return {
      isValid: true,
      extraMonthlyBudget: val,
      error: null,
    };
  }

  return {
    isValid: true,
    extraMonthlyBudget: 1000,
    error: null,
  };
};

module.exports = {
  VALID_DATE_RANGES,
  validateAnalyticsRange,
  validateForecastParams,
};
