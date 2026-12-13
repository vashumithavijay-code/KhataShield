const express = require('express');
const {
  getDashboardAnalytics,
  getLoanAnalysis,
  previewLoanCalculation,
} = require('../controllers/analysisController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all analysis routes with JWT authentication
router.use(protect);

router.get('/dashboard', getDashboardAnalytics);
router.get('/loan/:id', getLoanAnalysis);
router.post('/calculate', previewLoanCalculation);

module.exports = router;
