/**
 * Explainable Rule-Based Loan Risk Assessment Engine
 *
 * Evaluates borrowing risk out of 100 based on:
 * 1. Effective interest rate burden (up to 35 pts)
 * 2. Additional charges / fee burden (up to 20 pts)
 * 3. Repayment amount relative to principal & installment discrepancy (up to 20 pts)
 * 4. Repayment frequency & duration pressure (up to 15 pts)
 * 5. Clarity of loan terms (up to 10 pts)
 */

const RISK_DISCLAIMER =
  'This risk score is an educational financial-awareness indicator generated from rule-based thresholds and user-entered terms. It is not a legally certified credit rating or formal lending assessment.';

const getRiskCategory = (score) => {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Moderate';
  return 'Low';
};

/**
 * Runs transparent risk rules on a loan and its calculated metrics.
 * @param {object} loan
 * @param {object} calc
 * @returns {object}
 */
const assessLoanRisk = (loan, calc) => {
  const reasons = [];
  const warnings = [];
  const recommendations = [];
  const scoreBreakdown = [];

  const principal = calc.principalAmount || 0;
  const allInEar = calc.allInEffectiveAnnualRate || 0;
  const charges = calc.additionalCharges || 0;
  const totalRepayment = calc.totalRepayment || 0;
  const durationInDays = calc.durationInDays || 0;
  const durationInYears = calc.durationInYears || 0;
  const frequency = loan.repaymentFrequency || 'monthly';
  const method = loan.interestMethod || 'simple';
  const termsClarity = loan.termsClarity || 'clear';

  // 1. Interest Rate Burden (max 35 pts)
  let interestPoints = 0;
  if (allInEar >= 100) {
    interestPoints = 35;
    reasons.push(
      `Extreme effective borrowing cost: all-in effective annual rate is ${allInEar}%, which can rapidly trap borrowers in debt.`
    );
    warnings.push('Effective annual borrowing cost exceeds 100% APR equivalent.');
  } else if (allInEar >= 60) {
    interestPoints = 28;
    reasons.push(
      `Very high borrowing cost: all-in effective annual rate is ${allInEar}%, substantially above standard formal lending rates.`
    );
    warnings.push('Effective annual interest burden is very high (>= 60%).');
  } else if (allInEar >= 36) {
    interestPoints = 20;
    reasons.push(
      `Elevated borrowing cost: all-in effective annual rate is ${allInEar}%, exceeding typical regulated microfinance rates.`
    );
    warnings.push('Annualized borrowing cost exceeds 36%.');
  } else if (allInEar >= 20) {
    interestPoints = 10;
    reasons.push(
      `Moderate interest burden: all-in effective annual rate is ${allInEar}%.`
    );
  } else if (allInEar >= 12) {
    interestPoints = 4;
    reasons.push(
      `Manageable interest rate: all-in effective annual rate is ${allInEar}%.`
    );
  } else {
    reasons.push(
      `Low interest burden: all-in effective annual rate is ${allInEar}%.`
    );
  }

  scoreBreakdown.push({
    factor: 'Effective Interest Burden',
    points: interestPoints,
    maxPoints: 35,
    detail: `All-in Effective Annual Rate: ${allInEar}%`,
  });

  // 2. Additional Charges / Fee Burden (max 20 pts)
  const feeRatio = principal > 0 ? (charges / principal) * 100 : 0;
  let feePoints = 0;
  if (feeRatio >= 15) {
    feePoints = 20;
    reasons.push(
      `Excessive upfront or hidden charges: additional fees equal ${feeRatio.toFixed(1)}% of principal.`
    );
    warnings.push('Additional charges exceed 15% of the borrowed principal.');
  } else if (feeRatio >= 8) {
    feePoints = 14;
    reasons.push(
      `High additional charges: fees account for ${feeRatio.toFixed(1)}% of the loan principal.`
    );
    warnings.push('Additional charges significantly inflate the true borrowing cost.');
  } else if (feeRatio >= 3) {
    feePoints = 8;
    reasons.push(
      `Notable additional charges equal ${feeRatio.toFixed(1)}% of the principal.`
    );
  } else if (charges > 0) {
    feePoints = 3;
    reasons.push(
      `Minor additional charges present (${feeRatio.toFixed(1)}% of principal).`
    );
  }

  scoreBreakdown.push({
    factor: 'Additional Charges & Fees',
    points: feePoints,
    maxPoints: 20,
    detail: `Charges represent ${feeRatio.toFixed(1)}% of principal`,
  });

  // 3. Repayment Amount Relative to Principal & Discrepancy Check (max 20 pts)
  const repaymentRatio = principal > 0 ? totalRepayment / principal : 1;
  let repaymentPoints = 0;

  if (repaymentRatio >= 2.0) {
    repaymentPoints += 15;
    reasons.push(
      `Heavy total repayment burden: total repayment (${totalRepayment}) is ${repaymentRatio.toFixed(2)}× the principal.`
    );
    warnings.push('Total repayment is at least double the borrowed amount.');
  } else if (repaymentRatio >= 1.5) {
    repaymentPoints += 10;
    reasons.push(
      `High repayment multiple: total repayment is ${repaymentRatio.toFixed(2)}× the principal.`
    );
  } else if (repaymentRatio >= 1.25) {
    repaymentPoints += 5;
    reasons.push(
      `Total repayment is ${repaymentRatio.toFixed(2)}× the borrowed principal.`
    );
  }

  // Flag if borrower's entered installment * count exceeds calculated total by > 5%
  if (
    calc.enteredTotalScheduled > 0 &&
    calc.enteredTotalScheduled > totalRepayment * 1.05
  ) {
    repaymentPoints = Math.min(20, repaymentPoints + 5);
    reasons.push(
      `Installment mismatch: scheduled repayments (${calc.enteredTotalScheduled}) exceed calculated total (${totalRepayment}).`
    );
    warnings.push(
      'Entered repayment installments add up to more than the stated principal, interest, and charges.'
    );
  }

  scoreBreakdown.push({
    factor: 'Repayment-to-Principal Burden',
    points: repaymentPoints,
    maxPoints: 20,
    detail: `Total repayment is ${repaymentRatio.toFixed(2)}× principal`,
  });

  // 4. Repayment Frequency & Duration Pressure (max 15 pts)
  let schedulePoints = 0;
  if (frequency === 'daily') {
    schedulePoints += 10;
    reasons.push(
      'Daily repayment collections create high day-to-day cash-flow pressure and leave little buffer for slow business days.'
    );
    warnings.push('Daily collection schedule increases missed-payment penalty risk.');
  } else if (frequency === 'weekly') {
    schedulePoints += 5;
    reasons.push(
      'Weekly repayment schedule requires steady short-term cash liquidity.'
    );
  }

  if (durationInDays > 0 && durationInDays <= 30 && allInEar >= 36) {
    schedulePoints = Math.min(15, schedulePoints + 5);
    reasons.push(
      'Short loan tenure (<= 30 days) combined with high annualized cost creates rollover risk.'
    );
  } else if (method === 'compound' && durationInYears >= 2) {
    schedulePoints = Math.min(15, schedulePoints + 5);
    reasons.push(
      'Long-duration compounding (2+ years) accelerates total interest growth if balances remain unpaid.'
    );
  }

  scoreBreakdown.push({
    factor: 'Schedule & Duration Pressure',
    points: schedulePoints,
    maxPoints: 15,
    detail: `Frequency: ${frequency}, Duration: ${calc.durationInDays} days`,
  });

  // 5. Clarity of Loan Terms (max 10 pts)
  let clarityPoints = 0;
  if (termsClarity === 'unclear') {
    clarityPoints = 10;
    reasons.push(
      'Loan terms are marked as unclear, increasing the risk of unexpected penalties or changing demands.'
    );
    warnings.push('Unclear loan terms detected — request written terms before making payments.');
  } else if (termsClarity === 'verbal_only') {
    clarityPoints = 6;
    reasons.push(
      'Agreement is verbal only without written documentation, making disputes difficult to resolve.'
    );
    warnings.push('No written agreement recorded; keep signed receipts for every payment.');
  }

  if (
    clarityPoints < 10 &&
    !loan.description &&
    (charges > 0 || frequency === 'daily')
  ) {
    clarityPoints = Math.min(10, clarityPoints + 2);
  }

  scoreBreakdown.push({
    factor: 'Clarity of Loan Terms',
    points: clarityPoints,
    maxPoints: 10,
    detail: `Terms clarity: ${termsClarity.replace('_', ' ')}`,
  });

  // Final Score & Category
  const riskScore = Math.min(
    100,
    interestPoints + feePoints + repaymentPoints + schedulePoints + clarityPoints
  );
  const riskCategory = getRiskCategory(riskScore);

  // Actionable Recommendations
  if (allInEar >= 36) {
    recommendations.push(
      'Compare this loan against a bank, cooperative society, or Mudra/SHG credit line to refinance at a lower annual rate.'
    );
  }
  if (charges > 0) {
    recommendations.push(
      'Ask for a written itemization of all processing fees, deductions, and penalty clauses before taking or renewing the loan.'
    );
  }
  if (frequency === 'daily' || frequency === 'weekly') {
    recommendations.push(
      'Maintain a small emergency cash buffer equal to 3–5 installments to avoid late penalties on low-income days.'
    );
  }
  if (termsClarity !== 'clear') {
    recommendations.push(
      'Record the principal, interest rate, due dates, and every installment receipt in writing or via digital payment messages.'
    );
  }
  if (calc.enteredTotalScheduled > totalRepayment * 1.05) {
    recommendations.push(
      'Verify the installment calculation with the lender immediately—your installment total exceeds the stated principal plus interest.'
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Continue tracking every payment date and receipt to close the loan on schedule without late charges.'
    );
  }

  return {
    riskScore,
    riskCategory,
    reasons,
    warnings,
    recommendations,
    scoreBreakdown,
    disclaimer: RISK_DISCLAIMER,
  };
};

module.exports = {
  assessLoanRisk,
  getRiskCategory,
  RISK_DISCLAIMER,
};
