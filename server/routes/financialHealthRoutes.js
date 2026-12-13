const express = require('express');
const {
  getFinancialHealthOverview,
  getFinancialHealthScore,
  updateFinancialProfile,
  getFinancialRecommendations,
  generateDebtPlan,
} = require('../controllers/financialHealthController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/overview', getFinancialHealthOverview);
router.get('/score', getFinancialHealthScore);
router.put('/profile', updateFinancialProfile);
router.get('/recommendations', getFinancialRecommendations);
router.post('/debt-plan', generateDebtPlan);

module.exports = router;
