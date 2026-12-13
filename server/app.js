const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const { parseAllowedOrigins } = require('./config/env');
const { sanitizeInputs } = require('./middleware/sanitizeMiddleware');
const { requestLogger } = require('./middleware/requestLogger');
const authRoutes = require('./routes/authRoutes');
const loanRoutes = require('./routes/loanRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const repaymentRoutes = require('./routes/repaymentRoutes');
const financialHealthRoutes = require('./routes/financialHealthRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Hide framework signature header
app.disable('x-powered-by');

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// Explicit CORS configuration from CLIENT_URL environment variable
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser tools (curl, Supertest) with no Origin header
      if (!origin) return callback(null, true);
      const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('CORS_ORIGIN_NOT_ALLOWED');
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsing with strict size limits
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

// Sanitize incoming body, query, and params against NoSQL operator injection
app.use(sanitizeInputs);

// Safe request logging (no bodies, tokens, or financial payloads logged)
app.use(requestLogger);

// Health check endpoint (does not expose secrets or sensitive metadata)
app.get('/api/health', (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.status(200).json({
    success: true,
    service: 'KhataShield API',
    databaseStatus: dbStates[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/repayments', repaymentRoutes);
app.use('/api/financial-health', financialHealthRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
