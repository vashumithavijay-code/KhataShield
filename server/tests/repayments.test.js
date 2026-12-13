const path = require('path');
const dotenv = require('dotenv');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const { buildRepaymentScheduleAndSummary } = require('../services/repaymentService');

describe('Repayment Schedule & Balance Calculation Unit Tests', () => {
  test('calculates remaining balance against total due (principal + interest + charges), not principal alone', () => {
    const loan = {
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 12,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      loanDate: '2026-11-01',
      repaymentFrequency: 'monthly',
      loanDurationValue: 3,
      loanDurationUnit: 'months',
      additionalCharges: 200,
      totalPaid: 0,
    };

    // Simple interest for 3 months at 12% annual = 10000 * 0.12 * (3/12) = 300
    // Total due = 10000 + 300 + 200 = 10500 (3500/month x 3)
    const repayments = [{ amount: 4000, paymentDate: '2026-11-15' }];
    const { repaymentSummary, schedule, scheduleSummary } = buildRepaymentScheduleAndSummary(
      loan,
      repayments,
      new Date('2026-12-10')
    );

    expect(repaymentSummary.originalPrincipal).toBe(10000);
    expect(repaymentSummary.totalInterest).toBe(300);
    expect(repaymentSummary.additionalCharges).toBe(200);
    expect(repaymentSummary.totalRepaymentDue).toBe(10500);
    expect(repaymentSummary.totalPaid).toBe(4000);
    // Remaining is 10500 - 4000 = 6500 (NOT 10000 - 4000 = 6000)
    expect(repaymentSummary.remainingBalance).toBe(6500);
    expect(repaymentSummary.progressPercentage).toBe(38.1);

    // Installment 1 (3500) is Paid; Installment 2 (3500) has 500 paid -> Partially Paid; Installment 3 is Pending
    expect(schedule).toHaveLength(3);
    expect(schedule[0].status).toBe('Paid');
    expect(schedule[1].status).toBe('Partially Paid');
    expect(schedule[1].amountPaid).toBe(500);
    expect(schedule[1].remainingAmount).toBe(3000);
    expect(schedule[2].status).toBe('Pending');
    expect(scheduleSummary.paidCount).toBe(1);
    expect(scheduleSummary.partiallyPaidCount).toBe(1);
  });

  test('marks unpaid past-due installments as Overdue', () => {
    const loan = {
      principalAmount: 6000,
      interestInputType: 'rate',
      interestRate: 0,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      loanDate: '2026-01-01',
      repaymentFrequency: 'monthly',
      loanDurationValue: 3,
      loanDurationUnit: 'months',
      additionalCharges: 0,
    };

    const { schedule, scheduleSummary } = buildRepaymentScheduleAndSummary(
      loan,
      [],
      new Date('2026-06-01')
    );

    expect(schedule.every((row) => row.status === 'Overdue')).toBe(true);
    expect(scheduleSummary.overdueCount).toBe(3);
    expect(scheduleSummary.overdueAmount).toBe(6000);
  });
});

describe('Repayment Management API Integration Tests', () => {
  const tag = Date.now();
  const userAEmail = `rep_user_a_${tag}@khatashield.test`;
  const userBEmail = `rep_user_b_${tag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let loanId = null;
  let firstRepaymentId = null;

  beforeAll(async () => {
    await connectDB();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Repayment User A',
      email: userAEmail,
      password,
    });
    tokenA = regA.body.data.token;
    userAId = regA.body.data.user.id;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Repayment User B',
      email: userBEmail,
      password,
    });
    tokenB = regB.body.data.token;
    userBId = regB.body.data.user.id;

    // Principal 10000, 12% annual simple for 12 months = 1200 interest + 300 charges = 11500 total due
    const loanRes = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: 'Mahajan Finance',
        principalAmount: 10000,
        interestInputType: 'rate',
        interestRate: 12,
        interestRatePeriod: 'annual',
        interestMethod: 'simple',
        loanDate: '2026-12-01',
        repaymentFrequency: 'monthly',
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        additionalCharges: 300,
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

  test('rejects unauthorized repayment creation and retrieval with 401', async () => {
    const postRes = await request(app).post(`/api/loans/${loanId}/repayments`).send({
      amount: 1000,
      paymentDate: '2026-12-10',
      paymentMethod: 'Cash',
    });
    expect(postRes.statusCode).toBe(401);

    const getRes = await request(app).get('/api/repayments');
    expect(getRes.statusCode).toBe(401);
  });

  test('rejects invalid payment amount and invalid payment method with 400', async () => {
    const res = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: -250,
        paymentDate: '2026-12-10',
        paymentMethod: 'Crypto',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('blocks User B from recording or viewing repayments on User A loan (403)', async () => {
    const postRes = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        amount: 500,
        paymentDate: '2026-12-10',
        paymentMethod: 'Cash',
      });
    expect(postRes.statusCode).toBe(403);

    const getRes = await request(app)
      .get(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getRes.statusCode).toBe(403);
  });

  test('records partial repayment and preserves original loan principal & rate', async () => {
    const res = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 1500,
        paymentDate: '2026-12-10',
        paymentMethod: 'UPI',
        transactionReference: `UTR-${tag}-1`,
        notes: 'First partial installment',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.repaymentSummary.totalRepaymentDue).toBe(11500);
    expect(res.body.data.repaymentSummary.totalPaid).toBe(1500);
    expect(res.body.data.repaymentSummary.remainingBalance).toBe(10000);
    expect(res.body.data.repaymentSummary.isFullyPaid).toBe(false);

    firstRepaymentId = res.body.data.repayment._id;

    // Original loan terms must remain unaltered
    const loanCheck = await Loan.findById(loanId);
    expect(loanCheck.principalAmount).toBe(10000);
    expect(loanCheck.interestRate).toBe(12);
    expect(loanCheck.repaymentStatus).toBe('active');
  });

  test('rejects duplicate transactionReference for the same loan with 409', async () => {
    const res = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 500,
        paymentDate: '2026-12-11',
        paymentMethod: 'UPI',
        transactionReference: `UTR-${tag}-1`,
      });

    expect(res.statusCode).toBe(409);
  });

  test('rejects overpayment exceeding remaining balance with 400', async () => {
    const res = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 10500,
        paymentDate: '2026-12-12',
        paymentMethod: 'Bank Transfer',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/exceeds the remaining balance/i);
  });

  test('records multiple repayments up to full payoff and marks loan completed', async () => {
    const secondRes = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 4000,
        paymentDate: '2026-12-12',
        paymentMethod: 'Cash',
      });

    expect(secondRes.statusCode).toBe(201);
    expect(secondRes.body.data.repaymentSummary.totalPaid).toBe(5500);
    expect(secondRes.body.data.repaymentSummary.remainingBalance).toBe(6000);

    const finalRes = await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 6000,
        paymentDate: '2026-12-13',
        paymentMethod: 'Bank Transfer',
        notes: 'Final settlement',
      });

    expect(finalRes.statusCode).toBe(201);
    expect(finalRes.body.data.repaymentSummary.totalPaid).toBe(11500);
    expect(finalRes.body.data.repaymentSummary.remainingBalance).toBe(0);
    expect(finalRes.body.data.repaymentSummary.progressPercentage).toBe(100);
    expect(finalRes.body.data.repaymentSummary.isFullyPaid).toBe(true);

    const loanCheck = await Loan.findById(loanId);
    expect(loanCheck.repaymentStatus).toBe('completed');
    expect(loanCheck.principalAmount).toBe(10000);
  });

  test('retrieves loan repayment history, schedule, and portfolio repayment overview', async () => {
    const loanRepRes = await request(app)
      .get(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(loanRepRes.statusCode).toBe(200);
    expect(loanRepRes.body.data.repayments).toHaveLength(3);
    expect(loanRepRes.body.data.schedule).toHaveLength(12);
    expect(loanRepRes.body.data.scheduleSummary.paidCount).toBe(12);

    const overviewRes = await request(app)
      .get('/api/repayments')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(overviewRes.statusCode).toBe(200);
    expect(overviewRes.body.data.overview.totalAmountDue).toBe(11500);
    expect(overviewRes.body.data.overview.totalAmountPaid).toBe(11500);
    expect(overviewRes.body.data.overview.outstandingBalance).toBe(0);
    expect(overviewRes.body.data.repayments).toHaveLength(3);
  });

  test('blocks User B from deleting User A repayment (403) and allows User A deletion restoring balance', async () => {
    const forbidRes = await request(app)
      .delete(`/api/repayments/${firstRepaymentId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbidRes.statusCode).toBe(403);

    const delRes = await request(app)
      .delete(`/api/repayments/${firstRepaymentId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.data.repaymentSummary.totalPaid).toBe(10000);
    expect(delRes.body.data.repaymentSummary.remainingBalance).toBe(1500);

    const loanCheck = await Loan.findById(loanId);
    expect(loanCheck.repaymentStatus).toBe('active');
  });
});
