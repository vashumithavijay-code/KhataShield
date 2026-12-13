const path = require('path');
const dotenv = require('dotenv');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');

describe('Loan CRUD, User Isolation & Analysis APIs', () => {
  const uniqueTag = Date.now();
  const userAEmail = `loan_user_a_${uniqueTag}@khatashield.test`;
  const userBEmail = `loan_user_b_${uniqueTag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let createdLoanId = null;

  beforeAll(async () => {
    await connectDB();

    const resA = await request(app).post('/api/auth/register').send({
      name: 'Borrower A',
      email: userAEmail,
      password,
    });
    tokenA = resA.body.data.token;
    userAId = resA.body.data.user.id;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Borrower B',
      email: userBEmail,
      password,
    });
    tokenB = resB.body.data.token;
    userBId = resB.body.data.user.id;
  });

  afterAll(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await Loan.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await disconnectDB();
  });

  test('blocks unauthenticated access to loan and analysis routes', async () => {
    const loansRes = await request(app).get('/api/loans');
    expect(loansRes.statusCode).toBe(401);

    const dashRes = await request(app).get('/api/analysis/dashboard');
    expect(dashRes.statusCode).toBe(401);
  });

  test('POST /api/loans rejects invalid loan input with 400', async () => {
    const res = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: 'X',
        principalAmount: -500,
        interestMethod: 'invalid_method',
        loanDate: 'not-a-date',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  test('POST /api/loans creates a loan and returns calculation and risk assessment', async () => {
    const res = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: 'Local Daily Financier',
        principalAmount: 20000,
        interestInputType: 'rate',
        interestRate: 5,
        interestRatePeriod: 'monthly',
        interestMethod: 'simple',
        loanDate: '2026-12-01',
        repaymentFrequency: 'daily',
        repaymentAmount: 300,
        loanDurationValue: 90,
        loanDurationUnit: 'days',
        additionalCharges: 1000,
        termsClarity: 'verbal_only',
        description: 'Shop stock replenishment',
        repaymentStatus: 'active',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.loan.lenderName).toBe('Local Daily Financier');
    expect(res.body.data.loan.calculation.totalRepayment).toBeGreaterThan(20000);
    expect(res.body.data.loan.riskAssessment.riskScore).toBeGreaterThan(0);
    expect(['Low', 'Moderate', 'High', 'Critical']).toContain(
      res.body.data.loan.riskAssessment.riskCategory
    );

    createdLoanId = res.body.data.loan._id;
  });

  test('GET /api/loans returns User A loans and supports search and pagination', async () => {
    const res = await request(app)
      .get('/api/loans?search=Financier&status=active&page=1&limit=10')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.loans).toHaveLength(1);
    expect(res.body.data.pagination.total).toBe(1);
  });

  test('prevents User B from reading, updating, analyzing, or deleting User A loan', async () => {
    const getRes = await request(app)
      .get(`/api/loans/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getRes.statusCode).toBe(403);

    const putRes = await request(app)
      .put(`/api/loans/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ lenderName: 'Hijacked Lender' });
    expect(putRes.statusCode).toBe(403);

    const analysisRes = await request(app)
      .get(`/api/analysis/loan/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(analysisRes.statusCode).toBe(403);

    const delRes = await request(app)
      .delete(`/api/loans/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delRes.statusCode).toBe(403);

    // User B's loan list must remain empty
    const listB = await request(app)
      .get('/api/loans')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.statusCode).toBe(200);
    expect(listB.body.data.loans).toHaveLength(0);
  });

  test('PUT /api/loans/:id updates loan fields and recalculates analysis', async () => {
    const res = await request(app)
      .put(`/api/loans/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        interestRate: 12,
        interestRatePeriod: 'annual',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 0,
        termsClarity: 'clear',
        repaymentAmount: 0,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.loan.calculation.totalInterest).toBe(2400);
    expect(res.body.data.loan.riskAssessment.riskCategory).toBe('Low');
  });

  test('GET /api/analysis/loan/:id returns detailed loan analysis', async () => {
    const res = await request(app)
      .get(`/api/analysis/loan/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.calculation.principalAmount).toBe(20000);
    expect(res.body.data.riskAssessment.disclaimer).toBeTruthy();
  });

  test('GET /api/analysis/dashboard aggregates User A real loan stats', async () => {
    const res = await request(app)
      .get('/api/analysis/dashboard')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary.totalLoans).toBe(1);
    expect(res.body.data.summary.totalBorrowed).toBe(20000);
    expect(res.body.data.summary.totalInterest).toBe(2400);
    expect(res.body.data.summary.totalRepayment).toBe(22400);
    expect(res.body.data.recentLoans).toHaveLength(1);
  });

  test('POST /api/analysis/calculate previews calculation without persisting', async () => {
    const res = await request(app)
      .post('/api/analysis/calculate')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        principalAmount: 10000,
        interestInputType: 'rate',
        interestRate: 24,
        interestRatePeriod: 'annual',
        interestMethod: 'compound',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 200,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.calculation.effectiveAnnualRate).toBeGreaterThan(24);
    expect(res.body.data.riskAssessment.riskScore).toBeGreaterThan(0);
  });

  test('DELETE /api/loans/:id deletes User A loan and returns 404 afterward', async () => {
    const delRes = await request(app)
      .delete(`/api/loans/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.success).toBe(true);

    const getRes = await request(app)
      .get(`/api/loans/${createdLoanId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(getRes.statusCode).toBe(404);
  });
});
