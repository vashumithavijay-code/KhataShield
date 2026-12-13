const path = require('path');
const dotenv = require('dotenv');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const {
  buildAnalyticsOverview,
  buildBorrowingTrends,
  buildRepaymentTrends,
  buildLoanComparison,
  buildFinancialForecast,
  buildAnalyticsInsights,
} = require('../services/analyticsService');

describe('Analytics & Financial Intelligence Service Unit Tests', () => {
  const referenceDate = new Date('2026-12-13T12:00:00Z');

  const sampleLoans = [
    {
      _id: 'loanRecent',
      lenderName: 'Bazaar Daily Credit',
      principalAmount: 20000,
      interestInputType: 'rate',
      interestRate: 4,
      interestRatePeriod: 'monthly',
      interestMethod: 'simple',
      loanDate: '2026-12-01',
      repaymentFrequency: 'monthly',
      loanDurationValue: 6,
      loanDurationUnit: 'months',
      additionalCharges: 400,
      repaymentStatus: 'active',
    },
    {
      _id: 'loanOlder',
      lenderName: 'Cooperative Society',
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 12,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      loanDate: '2026-01-15',
      repaymentFrequency: 'monthly',
      loanDurationValue: 12,
      loanDurationUnit: 'months',
      additionalCharges: 0,
      repaymentStatus: 'completed',
    },
  ];

  const sampleRepayments = [
    { loan: 'loanRecent', amount: 4000, paymentDate: '2026-12-05' },
    { loan: 'loanOlder', amount: 11200, paymentDate: '2026-06-10' },
  ];

  test('computes overview totals, borrowing trends, and repayment trends accurately', () => {
    const overview = buildAnalyticsOverview(sampleLoans, sampleRepayments, 'all', referenceDate);

    expect(overview.summary.totalLoans).toBe(2);
    expect(overview.summary.totalBorrowedAmount).toBe(30000);
    expect(overview.summary.totalAmountRepaid).toBe(15200);
    expect(overview.summary.activeLoansCount).toBe(1);
    expect(overview.summary.completedLoansCount).toBe(1);
    expect(overview.summary.totalOutstandingDebt).toBeGreaterThan(0);

    const borrowing = buildBorrowingTrends(sampleLoans, sampleRepayments, 'all', referenceDate);
    expect(borrowing.trends).toHaveLength(2);
    expect(borrowing.trends[0].monthKey).toBe('2026-01');
    expect(borrowing.trends[1].monthKey).toBe('2026-12');

    const repTrends30d = buildRepaymentTrends(sampleRepayments, '30d', referenceDate);
    expect(repTrends30d.trends).toHaveLength(1);
    expect(repTrends30d.trends[0].amountPaid).toBe(4000);
  });

  test('identifies highest-interest and completed loan intelligence highlights', () => {
    const comparison = buildLoanComparison(sampleLoans, sampleRepayments, 'all', referenceDate);

    expect(comparison.loans).toHaveLength(2);
    expect(comparison.highlights.highestInterestLoan.lenderName).toBe('Bazaar Daily Credit');
    expect(comparison.highlights.highestOutstandingLoan.lenderName).toBe('Bazaar Daily Credit');
    expect(comparison.comparisonNote).toMatch(/Effective Annual Rate/i);
  });

  test('generates deterministic forecast comparing current path vs extra payment scenario', () => {
    const forecast = buildFinancialForecast(sampleLoans, sampleRepayments, 2000, referenceDate);

    expect(forecast.currentState.activeLoansCount).toBe(1);
    expect(forecast.additionalPaymentForecast.monthsToDebtFree).toBeLessThanOrEqual(
      forecast.currentBehaviorForecast.monthsToDebtFree
    );
    expect(forecast.progressForecast).toHaveLength(4);
    expect(forecast.assumptions.length).toBeGreaterThanOrEqual(2);
  });

  test('handles empty datasets gracefully without fabricating insights', () => {
    const overview = buildAnalyticsOverview([], [], 'all', referenceDate);
    const comparison = buildLoanComparison([], [], 'all', referenceDate);
    const forecast = buildFinancialForecast([], [], 1000, referenceDate);
    const insights = buildAnalyticsInsights([], [], referenceDate);

    expect(overview.summary.totalLoans).toBe(0);
    expect(overview.summary.totalBorrowedAmount).toBe(0);
    expect(comparison.loans).toHaveLength(0);
    expect(forecast.currentState.currentOutstandingDebt).toBe(0);
    expect(insights).toEqual([]);
  });
});

describe('Analytics & Financial Intelligence API Integration Tests', () => {
  const tag = Date.now();
  const userAEmail = `an_user_a_${tag}@khatashield.test`;
  const userBEmail = `an_user_b_${tag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let loanId = null;

  beforeAll(async () => {
    await connectDB();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Analytics User A',
      email: userAEmail,
      password,
    });
    tokenA = regA.body.data.token;
    userAId = regA.body.data.user.id;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Analytics User B',
      email: userBEmail,
      password,
    });
    tokenB = regB.body.data.token;
    userBId = regB.body.data.user.id;

    const loanRes = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: 'Market Microcredit',
        principalAmount: 15000,
        interestInputType: 'rate',
        interestRate: 4,
        interestRatePeriod: 'monthly',
        interestMethod: 'simple',
        loanDate: new Date().toISOString().split('T')[0],
        repaymentFrequency: 'monthly',
        loanDurationValue: 6,
        loanDurationUnit: 'months',
        additionalCharges: 300,
        termsClarity: 'clear',
      });
    loanId = loanRes.body.data.loan._id;

    await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 3000,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: 'UPI',
      });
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

  test('rejects unauthorized requests with 401 across all analytics endpoints', async () => {
    const endpoints = [
      '/api/analytics/overview',
      '/api/analytics/borrowing-trends',
      '/api/analytics/repayment-trends',
      '/api/analytics/loan-comparison',
      '/api/analytics/forecast',
      '/api/analytics/insights',
    ];

    for (const url of endpoints) {
      const res = await request(app).get(url);
      expect(res.statusCode).toBe(401);
    }
  });

  test('rejects invalid date range and invalid forecast parameters with 400', async () => {
    const badRange = await request(app)
      .get('/api/analytics/overview?range=99y')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(badRange.statusCode).toBe(400);

    const badForecast = await request(app)
      .get('/api/analytics/forecast?extraMonthlyBudget=-100')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(badForecast.statusCode).toBe(400);
  });

  test('returns complete analytics, trends, loan comparison, forecast, and insights for User A', async () => {
    const overviewRes = await request(app)
      .get('/api/analytics/overview?range=30d')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(overviewRes.statusCode).toBe(200);
    expect(overviewRes.body.data.summary.totalBorrowedAmount).toBe(15000);
    expect(overviewRes.body.data.summary.totalAmountRepaid).toBe(3000);

    const borrowRes = await request(app)
      .get('/api/analytics/borrowing-trends?range=all')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(borrowRes.statusCode).toBe(200);
    expect(borrowRes.body.data.trends).toHaveLength(1);

    const repayRes = await request(app)
      .get('/api/analytics/repayment-trends?range=all')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(repayRes.statusCode).toBe(200);
    expect(repayRes.body.data.trends[0].amountPaid).toBe(3000);

    const compRes = await request(app)
      .get('/api/analytics/loan-comparison?range=all')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(compRes.statusCode).toBe(200);
    expect(compRes.body.data.loans).toHaveLength(1);
    expect(compRes.body.data.highlights.highestInterestLoan.lenderName).toBe('Market Microcredit');

    const forecastRes = await request(app)
      .get('/api/analytics/forecast?extraMonthlyBudget=1500')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(forecastRes.statusCode).toBe(200);
    expect(forecastRes.body.data.additionalPaymentForecast.extraMonthlyBudget).toBe(1500);

    // Ensure forecast did not mutate real MongoDB loan
    const loanDoc = await Loan.findById(loanId);
    expect(loanDoc.principalAmount).toBe(15000);
    expect(loanDoc.totalPaid).toBe(3000);

    const insightsRes = await request(app)
      .get('/api/analytics/insights')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(insightsRes.statusCode).toBe(200);
    expect(Array.isArray(insightsRes.body.data.insights)).toBe(true);
    expect(insightsRes.body.data.insights.length).toBeGreaterThan(0);
  });

  test('enforces strict user data isolation on analytics endpoints (User B sees empty dataset)', async () => {
    const resB = await request(app)
      .get('/api/analytics/overview?range=all')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(resB.statusCode).toBe(200);
    expect(resB.body.data.summary.totalLoans).toBe(0);
    expect(resB.body.data.summary.totalBorrowedAmount).toBe(0);

    const insightsB = await request(app)
      .get('/api/analytics/insights')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(insightsB.statusCode).toBe(200);
    expect(insightsB.body.data.insights).toEqual([]);
  });
});
