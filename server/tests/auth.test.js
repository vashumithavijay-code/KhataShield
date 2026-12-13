const path = require('path');
const dotenv = require('dotenv');
const request = require('supertest');

// Load server/.env before importing app or connecting to MongoDB Atlas
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

describe('Authentication & Protected Route APIs', () => {
  const testEmail = `auth_test_${Date.now()}@khatashield.test`;
  const testPassword = 'TestPassword123';
  let authToken = '';
  let createdUserId = null;

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    if (createdUserId) {
      await User.deleteOne({ _id: createdUserId });
    }
    await User.deleteMany({ email: testEmail });
    await disconnectDB();
  });

  test('GET /api/health returns connected database status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.databaseStatus).toBe('connected');
  });

  test('POST /api/auth/register creates a new user and returns JWT without exposing password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ramesh Kirana Store',
      email: testEmail,
      password: testPassword,
      businessOrOccupation: 'Small Shopkeeper',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(testEmail);
    expect(res.body.data.user.password).toBeUndefined();

    createdUserId = res.body.data.user.id;
    authToken = res.body.data.token;
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: testEmail,
      password: testPassword,
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/register rejects invalid email and weak password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  test('POST /api/auth/login succeeds with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: testPassword,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(testEmail);
    authToken = res.body.data.token;
  });

  test('POST /api/auth/login rejects wrong password with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword123',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me returns user profile when valid Bearer token is provided', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testEmail);
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('GET /api/auth/me rejects missing or invalid JWT token with 401', async () => {
    const noTokenRes = await request(app).get('/api/auth/me');
    expect(noTokenRes.statusCode).toBe(401);
    expect(noTokenRes.body.success).toBe(false);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badTokenRes.statusCode).toBe(401);
    expect(badTokenRes.body.success).toBe(false);
  });

  test('POST /api/auth/logout returns 200 acknowledgement', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
