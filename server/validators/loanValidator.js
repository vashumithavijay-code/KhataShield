const VALID_INTEREST_INPUT_TYPES = ['rate', 'amount'];
const VALID_INTEREST_RATE_PERIODS = ['monthly', 'annual'];
const VALID_INTEREST_METHODS = ['simple', 'compound', 'flat_amount'];
const VALID_REPAYMENT_FREQUENCIES = ['daily', 'weekly', 'monthly', 'lump_sum'];
const VALID_DURATION_UNITS = ['days', 'weeks', 'months', 'years'];
const VALID_TERMS_CLARITY = ['clear', 'verbal_only', 'unclear'];
const VALID_REPAYMENT_STATUS = ['active', 'completed', 'overdue', 'defaulted'];

const isFiniteNumber = (val) => typeof val === 'number' && Number.isFinite(val);

const parseOptionalNumber = (val) => {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
};

/**
 * Validates loan payloads for create (isUpdate=false) and update (isUpdate=true).
 */
const validateLoanInput = (body = {}, isUpdate = false) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];

  if (!isUpdate || safeBody.lenderName !== undefined) {
    const lenderName =
      typeof safeBody.lenderName === 'string' ? safeBody.lenderName.trim() : '';
    if (lenderName.length < 2 || lenderName.length > 120) {
      errors.push({
        field: 'lenderName',
        message: 'Lender name must be between 2 and 120 characters.',
      });
    }
  }

  if (!isUpdate || safeBody.principalAmount !== undefined) {
    const principal = parseOptionalNumber(safeBody.principalAmount);
    if (!isFiniteNumber(principal) || principal <= 0 || principal > 1000000000) {
      errors.push({
        field: 'principalAmount',
        message: 'Principal amount must be a number greater than 0.',
      });
    }
  }

  if (safeBody.interestInputType !== undefined) {
    if (!VALID_INTEREST_INPUT_TYPES.includes(safeBody.interestInputType)) {
      errors.push({
        field: 'interestInputType',
        message: 'Interest input type must be rate or amount.',
      });
    }
  }

  if (safeBody.interestRate !== undefined && safeBody.interestRate !== '') {
    const rate = parseOptionalNumber(safeBody.interestRate);
    if (!isFiniteNumber(rate) || rate < 0 || rate > 1000) {
      errors.push({
        field: 'interestRate',
        message: 'Interest rate must be a number between 0 and 1000.',
      });
    }
  }

  if (safeBody.interestRatePeriod !== undefined) {
    if (!VALID_INTEREST_RATE_PERIODS.includes(safeBody.interestRatePeriod)) {
      errors.push({
        field: 'interestRatePeriod',
        message: 'Interest rate period must be monthly or annual.',
      });
    }
  }

  if (safeBody.interestAmount !== undefined && safeBody.interestAmount !== '') {
    const amount = parseOptionalNumber(safeBody.interestAmount);
    if (!isFiniteNumber(amount) || amount < 0) {
      errors.push({
        field: 'interestAmount',
        message: 'Interest amount cannot be negative.',
      });
    }
  }

  if (!isUpdate || safeBody.interestMethod !== undefined) {
    const method = safeBody.interestMethod || (!isUpdate ? 'simple' : undefined);
    if (!VALID_INTEREST_METHODS.includes(method)) {
      errors.push({
        field: 'interestMethod',
        message: 'Interest method must be simple, compound, or flat_amount.',
      });
    }
  }

  if (!isUpdate || safeBody.loanDate !== undefined) {
    const parsedDate = new Date(safeBody.loanDate);
    if (!safeBody.loanDate || Number.isNaN(parsedDate.getTime())) {
      errors.push({
        field: 'loanDate',
        message: 'Please provide a valid loan date.',
      });
    }
  }

  if (!isUpdate || safeBody.repaymentFrequency !== undefined) {
    const freq = safeBody.repaymentFrequency || (!isUpdate ? 'monthly' : undefined);
    if (!VALID_REPAYMENT_FREQUENCIES.includes(freq)) {
      errors.push({
        field: 'repaymentFrequency',
        message: 'Repayment frequency must be daily, weekly, monthly, or lump_sum.',
      });
    }
  }

  if (safeBody.repaymentAmount !== undefined && safeBody.repaymentAmount !== '') {
    const repay = parseOptionalNumber(safeBody.repaymentAmount);
    if (!isFiniteNumber(repay) || repay < 0) {
      errors.push({
        field: 'repaymentAmount',
        message: 'Repayment amount cannot be negative.',
      });
    }
  }

  if (!isUpdate || safeBody.loanDurationValue !== undefined) {
    const durationVal = parseOptionalNumber(safeBody.loanDurationValue);
    if (!isFiniteNumber(durationVal) || durationVal < 1 || durationVal > 3650) {
      errors.push({
        field: 'loanDurationValue',
        message: 'Loan duration must be between 1 and 3650.',
      });
    }
  }

  if (!isUpdate || safeBody.loanDurationUnit !== undefined) {
    const unit = safeBody.loanDurationUnit || (!isUpdate ? 'months' : undefined);
    if (!VALID_DURATION_UNITS.includes(unit)) {
      errors.push({
        field: 'loanDurationUnit',
        message: 'Loan duration unit must be days, weeks, months, or years.',
      });
    }
  }

  if (safeBody.additionalCharges !== undefined && safeBody.additionalCharges !== '') {
    const charges = parseOptionalNumber(safeBody.additionalCharges);
    if (!isFiniteNumber(charges) || charges < 0) {
      errors.push({
        field: 'additionalCharges',
        message: 'Additional charges cannot be negative.',
      });
    }
  }

  if (safeBody.termsClarity !== undefined) {
    if (!VALID_TERMS_CLARITY.includes(safeBody.termsClarity)) {
      errors.push({
        field: 'termsClarity',
        message: 'Terms clarity must be clear, verbal_only, or unclear.',
      });
    }
  }

  if (safeBody.repaymentStatus !== undefined) {
    if (!VALID_REPAYMENT_STATUS.includes(safeBody.repaymentStatus)) {
      errors.push({
        field: 'repaymentStatus',
        message: 'Repayment status must be active, completed, overdue, or defaulted.',
      });
    }
  }

  if (safeBody.description !== undefined && typeof safeBody.description === 'string') {
    if (safeBody.description.trim().length > 1000) {
      errors.push({
        field: 'description',
        message: 'Description cannot exceed 1000 characters.',
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

module.exports = {
  validateLoanInput,
};
