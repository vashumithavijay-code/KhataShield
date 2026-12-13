/**
 * Loan Interest & Repayment Calculator Service
 *
 * Computes accurate borrowing costs for simple, compound, and flat-amount loans,
 * normalizes durations, derives daily/weekly/monthly repayment equivalents,
 * and distinguishes Nominal Annual Interest Rate from Effective Annual Rate (EAR).
 */

const round2 = (value) => {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

/**
 * Converts loan duration into normalized days and years.
 * Uses 365 days/year and 12 months/year as standard calendar conventions.
 */
const normalizeDuration = (value, unit) => {
  const numericValue = Number(value) || 0;

  switch (unit) {
    case 'days':
      return {
        durationInDays: numericValue,
        durationInYears: numericValue / 365,
      };
    case 'weeks':
      return {
        durationInDays: numericValue * 7,
        durationInYears: (numericValue * 7) / 365,
      };
    case 'months':
      return {
        durationInDays: numericValue * (365 / 12),
        durationInYears: numericValue / 12,
      };
    case 'years':
      return {
        durationInDays: numericValue * 365,
        durationInYears: numericValue,
      };
    default:
      return {
        durationInDays: numericValue * (365 / 12),
        durationInYears: numericValue / 12,
      };
  }
};

/**
 * Determines expected number of installments and compounding periods per year
 * from the repayment frequency and normalized duration.
 */
const getFrequencyMetrics = (repaymentFrequency, durationInDays, durationInYears, interestRatePeriod) => {
  switch (repaymentFrequency) {
    case 'daily':
      return {
        installmentCount: Math.max(1, Math.round(durationInDays)),
        periodsPerYear: 365,
        frequencyLabel: 'daily',
      };
    case 'weekly':
      return {
        installmentCount: Math.max(1, Math.round(durationInDays / 7)),
        periodsPerYear: 52,
        frequencyLabel: 'weekly',
      };
    case 'monthly':
      return {
        installmentCount: Math.max(1, Math.round(durationInYears * 12)),
        periodsPerYear: 12,
        frequencyLabel: 'monthly',
      };
    case 'lump_sum':
    default:
      return {
        installmentCount: 1,
        periodsPerYear: interestRatePeriod === 'monthly' ? 12 : 1,
        frequencyLabel: 'lump sum',
      };
  }
};

/**
 * Safely computes annualized effective rate percentage from a total return ratio
 * over durationInYears: ((1 + costRatio)^(1 / T) - 1) * 100.
 */
const computeAnnualizedEffectiveRate = (costRatio, durationInYears) => {
  if (costRatio <= 0 || durationInYears <= 0) return 0;

  // Guard tiny durations (< 1 day) from producing astronomical exponents
  const effectiveYears = Math.max(durationInYears, 1 / 365);
  const ear = (Math.pow(1 + costRatio, 1 / effectiveYears) - 1) * 100;

  if (!Number.isFinite(ear)) return 99999;
  return round2(Math.min(ear, 99999));
};

/**
 * Calculates comprehensive loan metrics and documents every assumption used.
 * @param {object} loanInput
 * @returns {object}
 */
const calculateLoanMetrics = (loanInput) => {
  const principal = Number(loanInput.principalAmount) || 0;
  const interestInputType = loanInput.interestInputType || 'rate';
  const rawInterestRate = Number(loanInput.interestRate) || 0;
  const interestRatePeriod = loanInput.interestRatePeriod || 'annual';
  const rawInterestAmount = Number(loanInput.interestAmount) || 0;
  const interestMethod = loanInput.interestMethod || 'simple';
  const repaymentFrequency = loanInput.repaymentFrequency || 'monthly';
  const enteredRepaymentAmount = Number(loanInput.repaymentAmount) || 0;
  const loanDurationValue = Number(loanInput.loanDurationValue) || 1;
  const loanDurationUnit = loanInput.loanDurationUnit || 'months';
  const additionalCharges = Number(loanInput.additionalCharges) || 0;

  const { durationInDays, durationInYears } = normalizeDuration(
    loanDurationValue,
    loanDurationUnit
  );

  const { installmentCount, periodsPerYear, frequencyLabel } = getFrequencyMetrics(
    repaymentFrequency,
    durationInDays,
    durationInYears,
    interestRatePeriod
  );

  const assumptions = [
    `Duration normalized as ${round2(durationInDays)} days (${round2(durationInYears)} years) using 365 days/year and 12 months/year.`,
    `Repayment schedule assumes ${installmentCount} ${frequencyLabel} installment(s).`,
  ];

  let nominalAnnualRate = 0;
  let totalInterest = 0;
  let effectiveAnnualRate = 0;

  if (interestInputType === 'rate') {
    nominalAnnualRate =
      interestRatePeriod === 'monthly' ? rawInterestRate * 12 : rawInterestRate;

    if (interestRatePeriod === 'monthly') {
      assumptions.push(
        `Monthly stated rate of ${rawInterestRate}% is scaled to a nominal annual rate of ${round2(nominalAnnualRate)}% (${rawInterestRate}% × 12) before compounding.`
      );
    } else {
      assumptions.push(
        `Stated rate of ${rawInterestRate}% is treated as a nominal annual interest rate.`
      );
    }

    const r = nominalAnnualRate / 100;

    if (interestMethod === 'compound') {
      // A = P * (1 + r/n)^(n*T)
      const compoundedTotal =
        principal * Math.pow(1 + r / periodsPerYear, periodsPerYear * durationInYears);
      totalInterest = Math.max(0, compoundedTotal - principal);

      // Pure interest EAR = ((1 + r/n)^n - 1) * 100
      effectiveAnnualRate =
        r > 0 ? (Math.pow(1 + r / periodsPerYear, periodsPerYear) - 1) * 100 : 0;

      assumptions.push(
        `Compound interest is compounded ${periodsPerYear} time(s) per year matching the ${frequencyLabel} schedule.`
      );
    } else {
      // Simple interest or flat_amount using rate: I = P * r * T
      totalInterest = Math.max(0, principal * r * durationInYears);
      effectiveAnnualRate =
        principal > 0
          ? computeAnnualizedEffectiveRate(totalInterest / principal, durationInYears)
          : 0;

      assumptions.push(
        `Simple interest is calculated on the original principal (I = P × r × T). Effective annual rate reflects annualized compounding if the same borrowing cost repeats over a full year.`
      );
    }
  } else {
    // interestInputType === 'amount'
    if (rawInterestAmount > 0) {
      totalInterest = rawInterestAmount;
      assumptions.push(
        `Total interest is taken directly from the stated interest amount (${round2(totalInterest)}).`
      );
    } else if (enteredRepaymentAmount > 0) {
      const totalFromInstallments = enteredRepaymentAmount * installmentCount;
      totalInterest = Math.max(0, totalFromInstallments - principal - additionalCharges);
      assumptions.push(
        `Interest amount was not entered separately, so it is inferred from ${installmentCount} installments × ${round2(enteredRepaymentAmount)} minus principal and additional charges.`
      );
    } else {
      totalInterest = 0;
      assumptions.push('No interest amount or installment amount was provided; interest defaulted to 0.');
    }

    if (principal > 0 && durationInYears > 0) {
      if (interestMethod === 'compound') {
        const growthRatio = (principal + totalInterest) / principal;
        const impliedNominalDecimal =
          periodsPerYear *
          (Math.pow(growthRatio, 1 / (periodsPerYear * durationInYears)) - 1);
        nominalAnnualRate = Math.max(0, impliedNominalDecimal * 100);
        effectiveAnnualRate = computeAnnualizedEffectiveRate(
          totalInterest / principal,
          durationInYears
        );
        assumptions.push(
          `Implied nominal annual rate (${round2(nominalAnnualRate)}%) is reverse-calculated assuming ${periodsPerYear} compounding periods/year.`
        );
      } else {
        nominalAnnualRate = (totalInterest / (principal * durationInYears)) * 100;
        effectiveAnnualRate = computeAnnualizedEffectiveRate(
          totalInterest / principal,
          durationInYears
        );
        assumptions.push(
          `Nominal annual rate (${round2(nominalAnnualRate)}%) is derived linearly from interest ÷ (principal × years).`
        );
      }
    }
  }

  const totalRepaymentWithoutCharges = principal + totalInterest;
  const totalRepayment = totalRepaymentWithoutCharges + additionalCharges;

  // All-in Effective Annual Rate includes additional charges / hidden fees
  const allInCostRatio = principal > 0 ? (totalInterest + additionalCharges) / principal : 0;
  const allInEffectiveAnnualRate = computeAnnualizedEffectiveRate(
    allInCostRatio,
    durationInYears
  );

  if (additionalCharges > 0) {
    assumptions.push(
      `Additional charges (${round2(additionalCharges)}) are included in total repayment and in the all-in effective annual rate (${round2(allInEffectiveAnnualRate)}%).`
    );
  }

  const calculatedInstallmentAmount = totalRepayment / installmentCount;
  const enteredTotalScheduled =
    enteredRepaymentAmount > 0 ? enteredRepaymentAmount * installmentCount : 0;

  const dailyEquivalent = totalRepayment / Math.max(1, durationInDays);
  const weeklyEquivalent = totalRepayment / Math.max(1, durationInDays / 7);
  const monthlyEquivalent = totalRepayment / Math.max(1 / 12, durationInYears * 12);

  return {
    principalAmount: round2(principal),
    additionalCharges: round2(additionalCharges),
    totalInterest: round2(totalInterest),
    totalRepaymentWithoutCharges: round2(totalRepaymentWithoutCharges),
    totalRepayment: round2(totalRepayment),
    nominalAnnualRate: round2(nominalAnnualRate),
    effectiveAnnualRate: round2(effectiveAnnualRate),
    allInEffectiveAnnualRate: round2(allInEffectiveAnnualRate),
    durationInDays: round2(durationInDays),
    durationInYears: round2(durationInYears),
    installmentCount,
    calculatedInstallmentAmount: round2(calculatedInstallmentAmount),
    enteredRepaymentAmount: round2(enteredRepaymentAmount),
    enteredTotalScheduled: round2(enteredTotalScheduled),
    repaymentBreakdown: {
      daily: round2(dailyEquivalent),
      weekly: round2(weeklyEquivalent),
      monthly: round2(monthlyEquivalent),
    },
    assumptions,
  };
};

module.exports = {
  calculateLoanMetrics,
  normalizeDuration,
  round2,
};
