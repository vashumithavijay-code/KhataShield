const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const Notification = require('../models/Notification');
const {
  buildNotificationCandidates,
  generateNotificationsForUser,
} = require('../services/notificationService');
const { runNotificationSweep } = require('../services/notificationScheduler');

describe('Notification Engine Unit Tests', () => {
  test('generates due-today, upcoming, and overdue reminders while skipping already-paid installments', () => {
    const referenceDate = new Date('2026-12-10T10:00:00Z');

    const user = {
      _id: 'u1',
      monthlyIncome: 30000,
      notificationPreferences: {
        repaymentReminders: true,
        overdueAlerts: true,
        financialHealthAlerts: true,
        loanAlerts: true,
      },
    };

    // Monthly loan started 2026-10-10 for 4 months -> installments due:
    // #1: Nov 10 (past due), #2: Dec 10 (due today), #3: Jan 10, #4: Feb 10
    const loan = {
      _id: 'loan1',
      lenderName: 'Daily Kirana Lender',
      principalAmount: 12000,
      interestInputType: 'rate',
      interestRate: 0,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      loanDate: '2026-10-10',
      repaymentFrequency: 'monthly',
      loanDurationValue: 4,
      loanDurationUnit: 'months',
      additionalCharges: 0,
      repaymentStatus: 'active',
    };

    // Pay off installment #1 (3000) completely so #1 MUST NOT trigger overdue alert
    const paidFirstInstallment = [{ loan: 'loan1', amount: 3000, paymentDate: '2026-11-09' }];

    const { candidates } = buildNotificationCandidates(
      user,
      [loan],
      paidFirstInstallment,
      referenceDate
    );

    const overdueAlerts = candidates.filter((c) => c.category === 'overdue_alert');
    const dueTodayAlerts = candidates.filter(
      (c) => c.category === 'repayment_reminder' && c.dedupeKey.startsWith('due_today:')
    );

    expect(overdueAlerts).toHaveLength(0);
    expect(dueTodayAlerts).toHaveLength(1);
    expect(dueTodayAlerts[0].priority).toBe('High');
  });

  test('respects disabled notification preferences and flags unpaid overdue installments', () => {
    const referenceDate = new Date('2026-12-15T10:00:00Z');
    const loan = {
      _id: 'loan2',
      lenderName: 'Overdue Financier',
      principalAmount: 6000,
      interestInputType: 'rate',
      interestRate: 48,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      loanDate: '2026-10-01',
      repaymentFrequency: 'monthly',
      loanDurationValue: 3,
      loanDurationUnit: 'months',
      additionalCharges: 0,
      repaymentStatus: 'active',
    };

    const userAllEnabled = {
      _id: 'u2',
      notificationPreferences: {
        repaymentReminders: true,
        overdueAlerts: true,
        financialHealthAlerts: true,
        loanAlerts: true,
      },
    };
    const enabledResult = buildNotificationCandidates(userAllEnabled, [loan], [], referenceDate);
    expect(enabledResult.candidates.some((c) => c.category === 'overdue_alert')).toBe(true);
    expect(enabledResult.candidates.some((c) => c.category === 'loan_alert')).toBe(true);

    const userOverdueDisabled = {
      _id: 'u2',
      notificationPreferences: {
        repaymentReminders: false,
        overdueAlerts: false,
        financialHealthAlerts: false,
        loanAlerts: false,
      },
    };
    const disabledResult = buildNotificationCandidates(
      userOverdueDisabled,
      [loan],
      [],
      referenceDate
    );
    expect(disabledResult.candidates).toHaveLength(0);
  });
});

describe('Notification Center & Preferences API Integration Tests', () => {
  const tag = Date.now();
  const userAEmail = `notif_user_a_${tag}@khatashield.test`;
  const userBEmail = `notif_user_b_${tag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let loanId = null;
  let firstNotificationId = null;

  beforeAll(async () => {
    await connectDB();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Notif User A',
      email: userAEmail,
      password,
    });
    tokenA = regA.body.data.token;
    userAId = regA.body.data.user.id;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Notif User B',
      email: userBEmail,
      password,
    });
    tokenB = regB.body.data.token;
    userBId = regB.body.data.user.id;

    // Loan originated 2 months ago -> has overdue installment + high interest alert
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    const loanRes = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: 'Alert Trigger Financier',
        principalAmount: 12000,
        interestInputType: 'rate',
        interestRate: 4,
        interestRatePeriod: 'monthly',
        interestMethod: 'simple',
        loanDate: twoMonthsAgo.toISOString().split('T')[0],
        repaymentFrequency: 'monthly',
        loanDurationValue: 6,
        loanDurationUnit: 'months',
        additionalCharges: 200,
        termsClarity: 'clear',
      });

    loanId = loanRes.body.data.loan._id;
  });

  afterAll(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await Notification.deleteMany({ user: { $in: userIds } });
      await Repayment.deleteMany({ user: { $in: userIds } });
      await Loan.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await disconnectDB();
  });

  test('blocks unauthorized access with 401', async () => {
    const listRes = await request(app).get('/api/notifications');
    expect(listRes.statusCode).toBe(401);

    const countRes = await request(app).get('/api/notifications/unread-count');
    expect(countRes.statusCode).toBe(401);

    const prefRes = await request(app).get('/api/notifications/preferences');
    expect(prefRes.statusCode).toBe(401);
  });

  test('retrieves generated notifications, prevents duplicates on repeated sync, and enforces user isolation', async () => {
    const listRes = await request(app)
      .get('/api/notifications?filter=unread')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.notifications.length).toBeGreaterThan(0);
    expect(listRes.body.data.unreadCount).toBeGreaterThan(0);

    const initialCount = listRes.body.data.unreadCount;
    firstNotificationId = listRes.body.data.notifications[0]._id;

    // Duplicate prevention: syncing again should create 0 new notifications
    const syncRes = await request(app)
      .post('/api/notifications/sync')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(syncRes.statusCode).toBe(200);
    expect(syncRes.body.data.createdCount).toBe(0);
    expect(syncRes.body.data.unreadCount).toBe(initialCount);

    // Scheduler sweep should also avoid creating duplicates
    await runNotificationSweep();
    const afterSweepCount = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(afterSweepCount.body.data.unreadCount).toBe(initialCount);

    // User B isolation
    const listB = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.statusCode).toBe(200);
    expect(listB.body.data.notifications).toHaveLength(0);
    expect(listB.body.data.unreadCount).toBe(0);
  });

  test('handles invalid notification IDs (400/404) and blocks cross-user modification (403)', async () => {
    const invalidIdRes = await request(app)
      .patch('/api/notifications/not-an-objectid/read')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(invalidIdRes.statusCode).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .patch(`/api/notifications/${missingId}/read`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(notFoundRes.statusCode).toBe(404);

    const forbidRead = await request(app)
      .patch(`/api/notifications/${firstNotificationId}/read`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbidRead.statusCode).toBe(403);

    const forbidDelete = await request(app)
      .delete(`/api/notifications/${firstNotificationId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbidDelete.statusCode).toBe(403);
  });

  test('supports mark as read, mark all as read, delete, and clear read notifications', async () => {
    const readOne = await request(app)
      .patch(`/api/notifications/${firstNotificationId}/read`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(readOne.statusCode).toBe(200);
    expect(readOne.body.data.notification.isRead).toBe(true);

    const markAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(markAll.statusCode).toBe(200);

    const unreadCheck = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(unreadCheck.body.data.unreadCount).toBe(0);

    const delOne = await request(app)
      .delete(`/api/notifications/${firstNotificationId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delOne.statusCode).toBe(200);

    const clearRead = await request(app)
      .delete('/api/notifications/read')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(clearRead.statusCode).toBe(200);

    const remainingList = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(remainingList.body.data.notifications).toHaveLength(0);
  });

  test('validates and persists notification preferences', async () => {
    const badPref = await request(app)
      .put('/api/notifications/preferences')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ repaymentReminders: 'yes' });
    expect(badPref.statusCode).toBe(400);

    const updatePref = await request(app)
      .put('/api/notifications/preferences')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        repaymentReminders: false,
        overdueAlerts: false,
        financialHealthAlerts: true,
        loanAlerts: false,
      });

    expect(updatePref.statusCode).toBe(200);
    expect(updatePref.body.data.preferences.repaymentReminders).toBe(false);
    expect(updatePref.body.data.preferences.overdueAlerts).toBe(false);
    expect(updatePref.body.data.preferences.financialHealthAlerts).toBe(true);

    // Generating notifications again with disabled loan/reminder categories must stay empty for User A
    const genRes = await generateNotificationsForUser(userAId);
    expect(genRes.createdCount).toBe(0);
  });
});
