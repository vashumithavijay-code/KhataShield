const express = require('express');
const {
  getAnalyticsOverview,
  getBorrowingTrends,
  getRepaymentTrends,
  getLoanComparison,
  getFinancialForecast,
  getAnalyticsInsights,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/overview', getAnalyticsOverview);
router.get('/borrowing-trends', getBorrowingTrends);
router.get('/repayment-trends', getRepaymentTrends);
router.get('/loan-comparison', getLoanComparison);
router.get('/forecast', getFinancialForecast);
router.get('/insights', getAnalyticsInsights);

module.exports = router;
