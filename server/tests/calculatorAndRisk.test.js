const { calculateLoanMetrics } = require('../services/loanCalculatorService');
const { assessLoanRisk, RISK_DISCLAIMER } = require('../services/riskAssessmentService');

describe('Loan Interest Calculator Service', () => {
  test('calculates simple annual interest accurately with monthly repayments', () => {
    const calc = calculateLoanMetrics({
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 12,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      repaymentFrequency: 'monthly',
      loanDurationValue: 12,
      loanDurationUnit: 'months',
      additionalCharges: 0,
    });

    expect(calc.totalInterest).toBe(1200);
    expect(calc.totalRepayment).toBe(11200);
    expect(calc.nominalAnnualRate).toBe(12);
    expect(calc.effectiveAnnualRate).toBe(12);
    expect(calc.installmentCount).toBe(12);
    expect(calc.calculatedInstallmentAmount).toBe(933.33);
    expect(calc.repaymentBreakdown.monthly).toBe(933.33);
    expect(calc.repaymentBreakdown.weekly).toBeGreaterThan(0);
    expect(calc.repaymentBreakdown.daily).toBeGreaterThan(0);
    expect(calc.assumptions.length).toBeGreaterThanOrEqual(3);
  });

  test('distinguishes nominal annual rate from compound effective annual rate (EAR)', () => {
    const calc = calculateLoanMetrics({
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 12,
      interestRatePeriod: 'annual',
      interestMethod: 'compound',
      repaymentFrequency: 'monthly',
      loanDurationValue: 12,
      loanDurationUnit: 'months',
      additionalCharges: 0,
    });

    // 10000 * (1 + 0.12/12)^12 - 10000 = 1268.25
    expect(calc.totalInterest).toBe(1268.25);
    expect(calc.totalRepayment).toBe(11268.25);
    expect(calc.nominalAnnualRate).toBe(12);
    expect(calc.effectiveAnnualRate).toBe(12.68);
    expect(calc.effectiveAnnualRate).toBeGreaterThan(calc.nominalAnnualRate);
  });

  test('scales monthly rate properly and reflects additional charges in all-in EAR', () => {
    const calc = calculateLoanMetrics({
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 5,
      interestRatePeriod: 'monthly',
      interestMethod: 'simple',
      repaymentFrequency: 'daily',
      loanDurationValue: 30,
      loanDurationUnit: 'days',
      additionalCharges: 500,
    });

    // 5% monthly = 60% nominal annual; I = 10000 * 0.60 * (30 / 365) = 493.15
    // Additional charges (500) are excluded from totalInterest and added to totalRepayment
    expect(calc.nominalAnnualRate).toBe(60);
    expect(calc.totalInterest).toBe(493.15);
    expect(calc.totalRepaymentWithoutCharges).toBe(10493.15);
    expect(calc.totalRepayment).toBe(10993.15);
    expect(calc.allInEffectiveAnnualRate).toBeGreaterThan(calc.effectiveAnnualRate);
    expect(calc.installmentCount).toBe(30);
    expect(calc.repaymentBreakdown.daily).toBeCloseTo(10993.15 / 30, 2);
  });

  test('infers interest from installment payments when interest amount is omitted', () => {
    const calc = calculateLoanMetrics({
      principalAmount: 10000,
      interestInputType: 'amount',
      interestAmount: 0,
      interestMethod: 'flat_amount',
      repaymentFrequency: 'daily',
      repaymentAmount: 500,
      loanDurationValue: 25,
      loanDurationUnit: 'days',
      additionalCharges: 0,
    });

    // 25 * 500 = 12500 -> implied interest = 2500
    expect(calc.totalInterest).toBe(2500);
    expect(calc.totalRepayment).toBe(12500);
    expect(calc.allInEffectiveAnnualRate).toBeGreaterThan(100);
  });
});

describe('Rule-Based Loan Risk Assessment Engine', () => {
  test('classifies a transparent low-interest monthly loan as Low risk', () => {
    const loan = {
      principalAmount: 50000,
      interestInputType: 'rate',
      interestRate: 10,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      repaymentFrequency: 'monthly',
      loanDurationValue: 12,
      loanDurationUnit: 'months',
      additionalCharges: 0,
      termsClarity: 'clear',
      description: 'Formal cooperative loan',
    };

    const calc = calculateLoanMetrics(loan);
    const risk = assessLoanRisk(loan, calc);

    expect(risk.riskScore).toBeLessThan(25);
    expect(risk.riskCategory).toBe('Low');
    expect(risk.reasons.length).toBeGreaterThan(0);
    expect(risk.recommendations.length).toBeGreaterThan(0);
    expect(risk.disclaimer).toBe(RISK_DISCLAIMER);
  });

  test('classifies high-rate daily loan with heavy fees and unclear terms as Critical risk', () => {
    const loan = {
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 10,
      interestRatePeriod: 'monthly',
      interestMethod: 'compound',
      repaymentFrequency: 'daily',
      repaymentAmount: 600,
      loanDurationValue: 30,
      loanDurationUnit: 'days',
      additionalCharges: 1500,
      termsClarity: 'unclear',
      description: '',
    };

    const calc = calculateLoanMetrics(loan);
    const risk = assessLoanRisk(loan, calc);

    expect(risk.riskScore).toBeGreaterThanOrEqual(75);
    expect(risk.riskCategory).toBe('Critical');
    expect(risk.warnings.length).toBeGreaterThanOrEqual(3);
    expect(risk.scoreBreakdown).toHaveLength(5);
  });
});
