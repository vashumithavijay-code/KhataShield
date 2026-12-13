const express = require('express');
const {
  createLoan,
  getLoans,
  getLoanById,
  updateLoan,
  deleteLoan,
} = require('../controllers/loanController');
const {
  createRepayment,
  getLoanRepayments,
} = require('../controllers/repaymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Protect every loan route with JWT authentication
router.use(protect);

router.route('/').post(createLoan).get(getLoans);
router.route('/:loanId/repayments').post(createRepayment).get(getLoanRepayments);
router.route('/:id').get(getLoanById).put(updateLoan).delete(deleteLoan);

module.exports = router;
