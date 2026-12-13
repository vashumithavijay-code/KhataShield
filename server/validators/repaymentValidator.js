const VALID_PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Other'];

const validateRepaymentInput = (body = {}) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];

  const amount = Number(safeBody.amount);
  if (
    safeBody.amount === undefined ||
    safeBody.amount === null ||
    safeBody.amount === '' ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 1000000000
  ) {
    errors.push({
      field: 'amount',
      message: 'Payment amount must be a number greater than 0.',
    });
  }

  const parsedDate = new Date(safeBody.paymentDate);
  if (!safeBody.paymentDate || Number.isNaN(parsedDate.getTime())) {
    errors.push({
      field: 'paymentDate',
      message: 'Please provide a valid payment date.',
    });
  }

  const method = safeBody.paymentMethod || 'Cash';
  if (!VALID_PAYMENT_METHODS.includes(method)) {
    errors.push({
      field: 'paymentMethod',
      message: 'Payment method must be Cash, Bank Transfer, UPI, or Other.',
    });
  }

  if (
    safeBody.transactionReference !== undefined &&
    typeof safeBody.transactionReference === 'string' &&
    safeBody.transactionReference.trim().length > 100
  ) {
    errors.push({
      field: 'transactionReference',
      message: 'Transaction reference cannot exceed 100 characters.',
    });
  }

  if (
    safeBody.notes !== undefined &&
    typeof safeBody.notes === 'string' &&
    safeBody.notes.trim().length > 500
  ) {
    errors.push({
      field: 'notes',
      message: 'Notes cannot exceed 500 characters.',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

module.exports = {
  validateRepaymentInput,
  VALID_PAYMENT_METHODS,
};
