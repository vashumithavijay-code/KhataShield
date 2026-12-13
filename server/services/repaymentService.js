const { calculateLoanMetrics, round2 } = require('./loanCalculatorService');

/**
 * Computes a due date offset from loanDate based on repaymentFrequency and installment index (1-based).
 */
const computeDueDate = (loanDate, frequency, index, durationValue, durationUnit) => {
  const due = new Date(loanDate);
  if (Number.isNaN(due.getTime())) return new Date();

  switch (frequency) {
    case 'daily':
      due.setDate(due.getDate() + index);
      break;
    case 'weekly':
      due.setDate(due.getDate() + index * 7);
      break;
    case 'monthly':
      due.setMonth(due.getMonth() + index);
      break;
    case 'lump_sum':
    default: {
      const val = Number(durationValue) || 1;
      if (durationUnit === 'days') due.setDate(due.getDate() + val);
      else if (durationUnit === 'weeks') due.setDate(due.getDate() + val * 7);
      else if (durationUnit === 'years') due.setFullYear(due.getFullYear() + val);
      else due.setMonth(due.getMonth() + val);
      break;
    }
  }
  return due;
};

/**
 * Generates an accurate installment-by-installment repayment schedule
 * and allocates actual recorded repayments FIFO without altering original loan terms.
 */
const buildRepaymentScheduleAndSummary = (loanInput, repayments = [], referenceDate = new Date()) => {
  const loan = loanInput.toObject ? loanInput.toObject() : loanInput;
  const calc = calculateLoanMetrics(loan);

  const totalRepaymentDue = round2(calc.totalRepayment);
  const actualPaidFromDocs = round2(
    repayments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  );
  const totalPaid = repayments.length > 0 ? actualPaidFromDocs : round2(Number(loan.totalPaid) || 0);
  const remainingBalance = round2(Math.max(0, totalRepaymentDue - totalPaid));
  const progressPercentage =
    totalRepaymentDue > 0
      ? round2(Math.min(100, (totalPaid / totalRepaymentDue) * 100))
      : 0;

  const installmentCount = Math.max(1, calc.installmentCount || 1);
  const baseInstallment = round2(totalRepaymentDue / installmentCount);

  // Normalize today's date to end of day for overdue comparison
  const todayStart = new Date(referenceDate);
  todayStart.setHours(0, 0, 0, 0);

  let allocatedTotal = 0;
  let remainingPaymentPool = totalPaid;

  let paidCount = 0;
  let partiallyPaidCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  let overdueAmount = 0;
  let nextDueInstallment = null;

  const schedule = [];

  for (let idx = 1; idx <= installmentCount; idx += 1) {
    const isLast = idx === installmentCount;
    const expectedPayment = isLast
      ? round2(Math.max(0, totalRepaymentDue - allocatedTotal))
      : baseInstallment;

    allocatedTotal = round2(allocatedTotal + expectedPayment);

    const amountPaid = round2(Math.min(expectedPayment, remainingPaymentPool));
    remainingPaymentPool = round2(Math.max(0, remainingPaymentPool - amountPaid));
    const remainingAmount = round2(Math.max(0, expectedPayment - amountPaid));

    const dueDate = computeDueDate(
      loan.loanDate,
      loan.repaymentFrequency,
      idx,
      loan.loanDurationValue,
      loan.loanDurationUnit
    );
    const dueStart = new Date(dueDate);
    dueStart.setHours(0, 0, 0, 0);
    const isPastDue = dueStart < todayStart && remainingAmount > 0.01;

    let status = 'Pending';
    if (remainingAmount <= 0.01) {
      status = 'Paid';
      paidCount += 1;
    } else if (amountPaid > 0) {
      status = 'Partially Paid';
      partiallyPaidCount += 1;
      if (isPastDue) {
        overdueAmount = round2(overdueAmount + remainingAmount);
      }
    } else if (isPastDue) {
      status = 'Overdue';
      overdueCount += 1;
      overdueAmount = round2(overdueAmount + remainingAmount);
    } else {
      status = 'Pending';
      pendingCount += 1;
    }

    const row = {
      installmentNumber: idx,
      dueDate,
      expectedPayment,
      amountPaid,
      remainingAmount,
      status,
      isPastDue,
    };

    if (!nextDueInstallment && remainingAmount > 0.01) {
      nextDueInstallment = row;
    }

    schedule.push(row);
  }

  const repaymentSummary = {
    originalPrincipal: calc.principalAmount,
    totalInterest: calc.totalInterest,
    additionalCharges: calc.additionalCharges,
    totalRepaymentDue,
    totalPaid,
    remainingBalance,
    progressPercentage,
    isFullyPaid: remainingBalance <= 0.01,
    scheduledInstallmentAmount: calc.calculatedInstallmentAmount,
    lenderDemandedInstallment: loan.repaymentAmount > 0 ? round2(loan.repaymentAmount) : null,
    installmentCount,
    paymentCount: repayments.length,
    lastPaymentDate:
      repayments.length > 0
        ? repayments[repayments.length - 1].paymentDate
        : loan.lastPaymentDate || null,
  };

  const scheduleSummary = {
    totalInstallments: installmentCount,
    paidCount,
    partiallyPaidCount,
    pendingCount,
    overdueCount,
    overdueAmount,
    nextDueDate: nextDueInstallment ? nextDueInstallment.dueDate : null,
    nextDueAmount: nextDueInstallment ? nextDueInstallment.remainingAmount : 0,
  };

  return {
    calculation: calc,
    repaymentSummary,
    schedule,
    scheduleSummary,
  };
};

module.exports = {
  buildRepaymentScheduleAndSummary,
  computeDueDate,
};
