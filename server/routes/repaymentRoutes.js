const express = require('express');
const {
  getAllRepayments,
  deleteRepayment,
} = require('../controllers/repaymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getAllRepayments);
router.delete('/:id', deleteRepayment);

module.exports = router;
