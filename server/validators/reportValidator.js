const mongoose = require('mongoose');
const { validateAnalyticsRange } = require('./analyticsValidator');

const validateReportParams = ({ loanId, range } = {}) => {
  if (loanId !== undefined && loanId !== '') {
    if (!mongoose.Types.ObjectId.isValid(loanId)) {
      return {
        isValid: false,
        range: 'all',
        error: 'Invalid loan identifier format.',
      };
    }
  }

  const rangeCheck = validateAnalyticsRange(range);
  if (!rangeCheck.isValid) {
    return {
      isValid: false,
      range: 'all',
      error: rangeCheck.error,
    };
  }

  return {
    isValid: true,
    range: rangeCheck.range,
    error: null,
  };
};

module.exports = {
  validateReportParams,
};
