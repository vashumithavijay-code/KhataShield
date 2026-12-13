const express = require('express');
const {
  downloadLoanStatementPdf,
  downloadRepaymentHistoryPdf,
  downloadFinancialHealthPdf,
  downloadAnalyticsPdf,
  downloadCompleteFinancialPdf,
  downloadCompleteFinancialExcel,
  getReportHistory,
  deleteReportHistoryItem,
} = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/loans/:loanId/pdf', downloadLoanStatementPdf);
router.get('/repayments/pdf', downloadRepaymentHistoryPdf);
router.get('/financial-health/pdf', downloadFinancialHealthPdf);
router.get('/analytics/pdf', downloadAnalyticsPdf);
router.get('/complete/pdf', downloadCompleteFinancialPdf);
router.get('/complete/excel', downloadCompleteFinancialExcel);

router.get('/history', getReportHistory);
router.delete('/history/:id', deleteReportHistoryItem);

module.exports = router;
