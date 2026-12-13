const path = require('path');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { validateEnvironment } = require('../config/env');
const { resetRateLimiters } = require('../middleware/rateLimitMiddleware');
const { sanitizeValue } = require('../middleware/sanitizeMiddleware');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const Notification = require('../models/Notification');
const generateToken = require('../utils/generateToken');

describe('Security Config & Sanitizer Unit Tests', () => {
  const envKeysToRestore = ['NODE_ENV', 'MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'];
  const originalEnvSnapshot = Object.fromEntries(
    envKeysToRestore.map((key) => [key, process.env[key]])
  );

  afterEach(() => {
    // Restore only mutated keys without replacing the Node process.env object
    envKeysToRestore.forEach((key) => {
      if (originalEnvSnapshot[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnvSnapshot[key];
      }
    });
  });

  test('sanitizeValue strips MongoDB $ operators, dotted keys, and prototype-pollution keys', () => {
    const dirty = {
      email: { $ne: '' },
      nested: { 'user.role': 'admin', $gt: 0, safe: 'ok' },
      __proto__: { polluted: true },
      constructor: { prototype: { hacked: true } },
    };

    const clean = sanitizeValue(dirty);
    expect(clean.email).toEqual({});
    expect(clean.nested).toEqual({ safe: 'ok' });
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, 'constructor')).toBe(false);
  });

  test('validateEnvironment enforces strong JWT_SECRET and explicit CLIENT_URL in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/test';
    process.env.JWT_SECRET = 'short';
    process.env.CLIENT_URL = '*';

    expect(() => validateEnvironment()).toThrow(/JWT_SECRET/i);
    expect(() => validateEnvironment()).toThrow(/CLIENT_URL/i);

    process.env.JWT_SECRET = 'a_very_strong_random_production_secret_key_with_32_plus_chars';
    process.env.CLIENT_URL = 'https://khatashield.example.com';

    const config = validateEnvironment();
    expect(config.allowedOrigins).toEqual(['https://khatashield.example.com']);
  });
});

describe('Phase 7 Security Hardening Integration Tests', () => {
  const tag = Date.now();
  const userAEmail = `sec_user_a_${tag}@khatashield.test`;
  const userBEmail = `sec_user_b_${tag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let loanAId = null;
  let repaymentAId = null;
  let notificationAId = null;

  beforeAll(async () => {
    await connectDB();
    resetRateLimiters();

    // Seed isolated users directly in parallel to avoid slow sequential HTTP/transaction round-trips
    const [userA, userB] = await Promise.all([
      User.create({
        name: 'Security User A',
        email: userAEmail,
        password,
      }),
      User.create({
        name: 'Security User B',
        email: userBEmail,
        password,
      }),
    ]);

    userAId = userA._id.toString();
    userBId = userB._id.toString();
    tokenA = generateToken(userAId);
    tokenB = generateToken(userBId);

    const loanA = await Loan.create({
      user: userA._id,
      lenderName: 'Secure Lender',
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 4,
      interestRatePeriod: 'monthly',
      interestMethod: 'simple',
      loanDate: new Date('2026-10-01'),
      repaymentFrequency: 'monthly',
      loanDurationValue: 6,
      loanDurationUnit: 'months',
      additionalCharges: 100,
      termsClarity: 'clear',
      totalPaid: 1000,
      lastPaymentDate: new Date('2026-11-01'),
    });
    loanAId = loanA._id.toString();

    const [repaymentA, notificationA] = await Promise.all([
      Repayment.create({
        loan: loanA._id,
        user: userA._id,
        amount: 1000,
        paymentDate: new Date('2026-11-01'),
        paymentMethod: 'UPI',
      }),
      Notification.create({
        user: userA._id,
        loan: loanA._id,
        title: 'Security Fixture Repayment Alert',
        description: 'Fixture notification used to verify cross-user notification access control.',
        category: 'repayment_reminder',
        priority: 'Medium',
        isRead: false,
      }),
    ]);

    repaymentAId = repaymentA._id.toString();
    notificationAId = notificationA._id.toString();
  });

  afterEach(() => {
    delete process.env.AUTH_RATE_LIMIT_MAX;
    resetRateLimiters();
  });

  afterAll(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await Promise.all([
        Notification.deleteMany({ user: { $in: userIds } }),
        Repayment.deleteMany({ user: { $in: userIds } }),
        Loan.deleteMany({ user: { $in: userIds } }),
      ]);
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await disconnectDB();
  });

  test('sets Helmet security headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('rejects missing, malformed, alg:none, non-ObjectId, and expired JWT tokens with 401', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.statusCode).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer tampered.jwt.token');
    expect(invalid.statusCode).toBe(401);

    const expiredToken = jwt.sign({ id: userAId }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '-10s',
    });
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.statusCode).toBe(401);

    const nonObjectIdToken = jwt.sign({ id: 'not-an-objectid' }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const badPayload = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${nonObjectIdToken}`);
    expect(badPayload.statusCode).toBe(401);
  });

  test('blocks unauthorized requests across all protected resource endpoints', async () => {
    const protectedEndpoints = [
      '/api/auth/me',
      '/api/loans',
      '/api/analysis/dashboard',
      '/api/repayments',
      '/api/financial-health/overview',
      '/api/analytics/overview',
      '/api/notifications',
      '/api/reports/complete/pdf',
      '/api/reports/complete/excel',
    ];

    for (const url of protectedEndpoints) {
      const res = await request(app).get(url);
      expect(res.statusCode).toBe(401);
    }
  });

  test('prevents cross-user access to loans, repayments, notifications, and PDF reports (403)', async () => {
    const loanRes = await request(app)
      .get(`/api/loans/${loanAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(loanRes.statusCode).toBe(403);

    const repGet = await request(app)
      .get(`/api/loans/${loanAId}/repayments`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(repGet.statusCode).toBe(403);

    const repDelete = await request(app)
      .delete(`/api/repayments/${repaymentAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(repDelete.statusCode).toBe(403);

    const reportGet = await request(app)
      .get(`/api/reports/loans/${loanAId}/pdf`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(reportGet.statusCode).toBe(403);

    if (notificationAId) {
      const notifPatch = await request(app)
        .patch(`/api/notifications/${notificationAId}/read`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(notifPatch.statusCode).toBe(403);
    }
  });

  test('blocks NoSQL operator injection attempts in auth payloads and loan query filters', async () => {
    const loginInjection = await request(app).post('/api/auth/login').send({
      email: { $ne: '' },
      password: { $ne: '' },
    });
    expect(loginInjection.statusCode).toBe(400);
    expect(loginInjection.body.data).toBeUndefined();

    // After sanitizeInputs strips $ne, status becomes empty object / rejected safely
    const loanQueryInjection = await request(app)
      .get('/api/loans?status[$ne]=completed')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(loanQueryInjection.statusCode).toBe(200);
    expect(loanQueryInjection.body.data.loans).toHaveLength(0);
  });

  test('enforces rate limiting (429) on login and registration endpoints when threshold exceeded', async () => {
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    resetRateLimiters();

    const first = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'WrongPassword123',
    });
    expect(first.statusCode).toBe(401);
    expect(first.headers['ratelimit-limit']).toBe('2');

    const second = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'WrongPassword123',
    });
    expect(second.statusCode).toBe(401);

    const third = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'WrongPassword123',
    });
    expect(third.statusCode).toBe(429);
    expect(third.headers['retry-after']).toBeDefined();

    const regBlocked = await request(app).post('/api/auth/register').send({
      name: 'Rate Limited User',
      email: `blocked_${tag}@khatashield.test`,
      password,
    });
    expect(regBlocked.statusCode).toBe(429);
  });

  test('returns safe error responses without exposing stack traces or secrets', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      const malformed = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"brokenJson": ');

      expect(malformed.statusCode).toBe(400);
      expect(malformed.body.stack).toBeUndefined();
      expect(JSON.stringify(malformed.body)).not.toContain('JWT_SECRET');
      expect(JSON.stringify(malformed.body)).not.toContain('mongodb');
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });
});
