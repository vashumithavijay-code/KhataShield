const path = require('path');
const dotenv = require('dotenv');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const { evaluateFinancialHealth, HEALTH_DISCLAIMER } = require('../services/financialHealthService');
const { simulateDebtFreePlan } = require('../services/debtPlannerService');

describe('Financial Health & Debt Planner Unit Tests', () => {
  test('returns incomplete-profile state when monthly income is missing', () => {
    const user = { monthlyIncome: null };
    const loans = [
      {
        _id: 'loan1',
        lenderName: 'Local Lender',
        principalAmount: 10000,
        interestInputType: 'rate',
        interestRate: 24,
        interestRatePeriod: 'annual',
        interestMethod: 'simple',
        loanDate: '2026-12-01',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 0,
        repaymentStatus: 'active',
      },
    ];

    const result = evaluateFinancialHealth(user, loans, [], new Date('2026-12-10'));

    expect(result.dtiAnalysis.isIncomeProvided).toBe(false);
    expect(result.dtiAnalysis.dtiRatio).toBeNull();
    expect(result.healthScore.status).toBe('incomplete_profile');
    expect(result.healthScore.score).toBeNull();
    expect(result.healthScore.disclaimer).toBe(HEALTH_DISCLAIMER);
    expect(result.recommendations.some((r) => r.title.match(/Complete Your Financial Profile/i))).toBe(
      true
    );
  });

  test('computes bounded 0-100 score, DTI ratio, and excludes completed loans from outstanding debt', () => {
    const user = { monthlyIncome: 25000 };
    const loans = [
      {
        _id: 'activeLoan',
        lenderName: 'Active Microfinance',
        principalAmount: 12000,
        interestInputType: 'rate',
        interestRate: 12,
        interestRatePeriod: 'annual',
        interestMethod: 'simple',
        loanDate: '2026-12-01',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 0,
        repaymentStatus: 'active',
      },
      {
        _id: 'completedLoan',
        lenderName: 'Closed Bank Loan',
        principalAmount: 20000,
        interestInputType: 'rate',
        interestRate: 10,
        interestRatePeriod: 'annual',
        interestMethod: 'simple',
        loanDate: '2025-01-01',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 0,
        repaymentStatus: 'completed',
      },
    ];

    const repayments = [
      { loan: 'activeLoan', amount: 2240, paymentDate: '2026-12-05' },
      { loan: 'completedLoan', amount: 22000, paymentDate: '2025-12-01' },
    ];

    const result = evaluateFinancialHealth(user, loans, repayments, new Date('2026-12-10'));

    // Active loan total due = 13440, paid = 2240 -> remaining = 11200
    // Completed loan must be excluded from outstanding debt & monthly obligations
    expect(result.debtOverview.totalOutstandingDebt).toBe(11200);
    expect(result.debtOverview.completedLoansCount).toBe(1);
    expect(result.debtOverview.activeLoansCount).toBe(1);

    // Monthly obligation of active loan = 13440 / 12 = 1120 -> DTI = (1120 / 25000) * 100 = 4.48%
    expect(result.dtiAnalysis.isIncomeProvided).toBe(true);
    expect(result.dtiAnalysis.dtiRatio).toBe(4.48);
    expect(result.dtiAnalysis.remainingIncomeAfterRepayments).toBe(23880);

    expect(result.healthScore.status).toBe('calculated');
    expect(result.healthScore.score).toBeGreaterThanOrEqual(0);
    expect(result.healthScore.score).toBeLessThanOrEqual(100);
    expect(['Excellent', 'Good', 'Fair', 'Poor', 'Critical']).toContain(
      result.healthScore.category
    );
  });

  test('prioritizes Debt Avalanche vs Debt Snowball and preserves minimum payments before extra allocation', () => {
    const activeLoans = [
      {
        id: 'smallLowRate',
        lenderName: 'Small Friendly Loan',
        outstandingBalance: 3000,
        effectiveAnnualRate: 12,
        minimumMonthlyPayment: 1000,
      },
      {
        id: 'largeHighRate',
        lenderName: 'Costly Informal Loan',
        outstandingBalance: 12000,
        effectiveAnnualRate: 72,
        minimumMonthlyPayment: 2000,
      },
    ];

    const avalanche = simulateDebtFreePlan(activeLoans, {
      extraMonthlyBudget: 2000,
      strategy: 'avalanche',
      referenceDate: new Date('2026-12-01'),
    });

    const snowball = simulateDebtFreePlan(activeLoans, {
      extraMonthlyBudget: 2000,
      strategy: 'snowball',
      referenceDate: new Date('2026-12-01'),
    });

    // Month 1 under Avalanche: 1000 min to small + 2000 min to large + 2000 extra to large
    // Both loans still get their minimums; total starting debt = 15000, total monthly = 5000 -> 3 months
    expect(avalanche.selectedPlan.totalMinimumMonthlyPayment).toBe(3000);
    expect(avalanche.selectedPlan.totalMonthlyPlannedPayment).toBe(5000);
    expect(avalanche.selectedPlan.monthsToDebtFree).toBe(3);
    expect(avalanche.selectedPlan.monthsSaved).toBeGreaterThan(0);

    // Avalanche targets Costly Informal Loan (72% EAR) first; Snowball closes Small Friendly Loan (3000) in Month 1
    expect(avalanche.selectedPlan.payoffOrder[0].lenderName).toBe('Costly Informal Loan');
    expect(snowball.selectedPlan.payoffOrder[0].lenderName).toBe('Small Friendly Loan');
    expect(snowball.selectedPlan.payoffOrder[0].payoffMonth).toBe(1);
    expect(avalanche.selectedPlan.projectedDebtFreeDate).toBeInstanceOf(Date);
  });
});

describe('Financial Health & Debt Planner API Integration Tests', () => {
  const tag = Date.now();
  const userAEmail = `fh_user_a_${tag}@khatashield.test`;
  const userBEmail = `fh_user_b_${tag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let loanId = null;

  beforeAll(async () => {
    await connectDB();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Health User A',
      email: userAEmail,
      password,
    });
    tokenA = regA.body.data.token;
    userAId = regA.body.data.user.id;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Health User B',
      email: userBEmail,
      password,
    });
    tokenB = regB.body.data.token;
    userBId = regB.body.data.user.id;

    const loanRes = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: 'Bazaar Credit',
        principalAmount: 24000,
        interestInputType: 'rate',
        interestRate: 3,
        interestRatePeriod: 'monthly',
        interestMethod: 'simple',
        loanDate: '2026-12-01',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 0,
        termsClarity: 'clear',
      });
    loanId = loanRes.body.data.loan._id;
  });

  afterAll(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await Repayment.deleteMany({ user: { $in: userIds } });
      await Loan.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await disconnectDB();
  });

  test('blocks unauthorized access to financial-health endpoints with 401', async () => {
    const overviewRes = await request(app).get('/api/financial-health/overview');
    expect(overviewRes.statusCode).toBe(401);

    const profileRes = await request(app)
      .put('/api/financial-health/profile')
      .send({ monthlyIncome: 20000 });
    expect(profileRes.statusCode).toBe(401);

    const planRes = await request(app)
      .post('/api/financial-health/debt-plan')
      .send({ extraMonthlyBudget: 1000, strategy: 'avalanche' });
    expect(planRes.statusCode).toBe(401);
  });

  test('returns incomplete profile before monthly income is saved', async () => {
    const res = await request(app)
      .get('/api/financial-health/score')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.healthScore.status).toBe('incomplete_profile');
    expect(res.body.data.healthScore.score).toBeNull();
    expect(res.body.data.dtiAnalysis.isIncomeProvided).toBe(false);
  });

  test('rejects zero or negative monthly income updates with 400', async () => {
    const zeroRes = await request(app)
      .put('/api/financial-health/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ monthlyIncome: 0 });
    expect(zeroRes.statusCode).toBe(400);

    const negRes = await request(app)
      .put('/api/financial-health/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ monthlyIncome: -5000 });
    expect(negRes.statusCode).toBe(400);
  });

  test('updates monthly income and calculates DTI, Financial Health Score, and recommendations', async () => {
    const putRes = await request(app)
      .put('/api/financial-health/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        monthlyIncome: 30000,
        monthlyExpenses: 12000,
        savingsGoal: 3000,
        extraDebtBudget: 1500,
      });

    expect(putRes.statusCode).toBe(200);
    expect(putRes.body.data.profile.monthlyIncome).toBe(30000);
    expect(putRes.body.data.healthScore.status).toBe('calculated');
    expect(putRes.body.data.healthScore.score).toBeGreaterThanOrEqual(0);
    expect(putRes.body.data.healthScore.score).toBeLessThanOrEqual(100);
    expect(putRes.body.data.dtiAnalysis.isIncomeProvided).toBe(true);
    expect(putRes.body.data.dtiAnalysis.dtiRatio).toBeGreaterThan(0);

    const recRes = await request(app)
      .get('/api/financial-health/recommendations')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(recRes.statusCode).toBe(200);
    expect(Array.isArray(recRes.body.data.recommendations)).toBe(true);
    expect(recRes.body.data.recommendations.length).toBeGreaterThan(0);
  });

  test('runs debt-free simulation without mutating actual MongoDB loan records', async () => {
    const planRes = await request(app)
      .post('/api/financial-health/debt-plan')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        extraMonthlyBudget: 2500,
        strategy: 'avalanche',
      });

    expect(planRes.statusCode).toBe(200);
    expect(planRes.body.data.selectedPlan.monthsToDebtFree).toBeGreaterThan(0);
    expect(planRes.body.data.comparison.avalanche).toBeDefined();
    expect(planRes.body.data.comparison.snowball).toBeDefined();

    // Actual MongoDB loan must remain untouched
    const loanAfter = await Loan.findById(loanId);
    expect(loanAfter.principalAmount).toBe(24000);
    expect(loanAfter.totalPaid).toBe(0);
    expect(loanAfter.repaymentStatus).toBe('active');
  });

  test('enforces strict user isolation across financial-health overview', async () => {
    const resB = await request(app)
      .get('/api/financial-health/overview')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(resB.statusCode).toBe(200);
    expect(resB.body.data.debtOverview.totalLoans).toBe(0);
    expect(resB.body.data.debtOverview.totalOutstandingDebt).toBe(0);
  });
});
