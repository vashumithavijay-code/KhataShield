const ExcelJS = require('exceljs');
const { round2 } = require('./loanCalculatorService');
const { sanitizeSpreadsheetText } = require('../utils/reportSanitizer');

const HEADER_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF0B1324' },
};

const HEADER_FONT = {
  bold: true,
  color: { argb: 'FFFFFFFF' },
  size: 11,
};

const TOTAL_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE2E8F0' },
};

const TOTAL_FONT = {
  bold: true,
  color: { argb: 'FF0F172A' },
};

const CURRENCY_FORMAT = '"₹"#,##0.00';
const DATE_FORMAT = 'yyyy-mm-dd';

const styleHeaderAndFreeze = (sheet, columnCount) => {
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columnCount },
  };

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });
};

/**
 * Generates a formatted 4-sheet Excel workbook (.xlsx) from real MongoDB user data.
 * Neutralizes formula-like user-entered strings to prevent formula injection.
 */
const generateCompleteFinancialExcel = async ({
  loansWithDetails = [],
  repayments = [],
  evaluation,
}) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'KhataShield';
  workbook.created = new Date();

  // =========================================================
  // Sheet 1 - Loan Summary
  // =========================================================
  const loanSheet = workbook.addWorksheet('Loan Summary');
  loanSheet.columns = [
    { header: 'Loan Name', key: 'lenderName', width: 26 },
    { header: 'Principal', key: 'principal', width: 16 },
    { header: 'Interest Rate', key: 'interestRate', width: 18 },
    { header: 'Total Repayment', key: 'totalRepayment', width: 18 },
    { header: 'Amount Paid', key: 'amountPaid', width: 16 },
    { header: 'Outstanding Balance', key: 'outstandingBalance', width: 20 },
    { header: 'Loan Status', key: 'loanStatus', width: 16 },
  ];

  let sumPrincipal = 0;
  let sumTotalRepayment = 0;
  let sumPaid = 0;
  let sumOutstanding = 0;

  loansWithDetails.forEach((item) => {
    const { loan, calculation, repaymentSummary, isCompleted } = item;
    sumPrincipal += calculation.principalAmount;
    sumTotalRepayment += repaymentSummary.totalRepaymentDue;
    sumPaid += repaymentSummary.totalPaid;
    sumOutstanding += isCompleted ? 0 : repaymentSummary.remainingBalance;

    const row = loanSheet.addRow({
      lenderName: sanitizeSpreadsheetText(loan.lenderName),
      principal: calculation.principalAmount,
      interestRate: sanitizeSpreadsheetText(`${calculation.allInEffectiveAnnualRate}% EAR`),
      totalRepayment: repaymentSummary.totalRepaymentDue,
      amountPaid: repaymentSummary.totalPaid,
      outstandingBalance: isCompleted ? 0 : repaymentSummary.remainingBalance,
      loanStatus: sanitizeSpreadsheetText(isCompleted ? 'completed' : loan.repaymentStatus),
    });

    row.getCell('principal').numFmt = CURRENCY_FORMAT;
    row.getCell('totalRepayment').numFmt = CURRENCY_FORMAT;
    row.getCell('amountPaid').numFmt = CURRENCY_FORMAT;
    row.getCell('outstandingBalance').numFmt = CURRENCY_FORMAT;
  });

  const loanTotalRow = loanSheet.addRow({
    lenderName: 'TOTAL',
    principal: round2(sumPrincipal),
    interestRate: '',
    totalRepayment: round2(sumTotalRepayment),
    amountPaid: round2(sumPaid),
    outstandingBalance: round2(sumOutstanding),
    loanStatus: '',
  });
  loanTotalRow.eachCell((cell, colNumber) => {
    cell.fill = TOTAL_FILL;
    cell.font = TOTAL_FONT;
    if ([2, 4, 5, 6].includes(colNumber)) {
      cell.numFmt = CURRENCY_FORMAT;
    }
  });
  styleHeaderAndFreeze(loanSheet, 7);

  // =========================================================
  // Sheet 2 - Repayment History
  // =========================================================
  const repaymentSheet = workbook.addWorksheet('Repayment History');
  repaymentSheet.columns = [
    { header: 'Loan Name', key: 'loanName', width: 26 },
    { header: 'Payment Date', key: 'paymentDate', width: 15 },
    { header: 'Amount Paid', key: 'amountPaid', width: 16 },
    { header: 'Payment Method', key: 'paymentMethod', width: 18 },
    { header: 'Transaction Reference', key: 'transactionReference', width: 24 },
    { header: 'Notes', key: 'notes', width: 32 },
  ];

  let sumRepayments = 0;
  repayments.forEach((rep) => {
    sumRepayments += Number(rep.amount) || 0;
    const row = repaymentSheet.addRow({
      loanName: sanitizeSpreadsheetText(rep.loan?.lenderName || 'Loan'),
      paymentDate: rep.paymentDate ? new Date(rep.paymentDate) : null,
      amountPaid: round2(Number(rep.amount) || 0),
      paymentMethod: sanitizeSpreadsheetText(rep.paymentMethod),
      transactionReference: sanitizeSpreadsheetText(rep.transactionReference || ''),
      notes: sanitizeSpreadsheetText(rep.notes || ''),
    });

    if (row.getCell('paymentDate').value) {
      row.getCell('paymentDate').numFmt = DATE_FORMAT;
    }
    row.getCell('amountPaid').numFmt = CURRENCY_FORMAT;
  });

  const repTotalRow = repaymentSheet.addRow({
    loanName: 'TOTAL RECORDED PAYMENTS',
    paymentDate: '',
    amountPaid: round2(sumRepayments),
    paymentMethod: '',
    transactionReference: '',
    notes: '',
  });
  repTotalRow.eachCell((cell, colNumber) => {
    cell.fill = TOTAL_FILL;
    cell.font = TOTAL_FONT;
    if (colNumber === 3) cell.numFmt = CURRENCY_FORMAT;
  });
  styleHeaderAndFreeze(repaymentSheet, 6);

  // =========================================================
  // Sheet 3 - Installment Schedule
  // =========================================================
  const scheduleSheet = workbook.addWorksheet('Installment Schedule');
  scheduleSheet.columns = [
    { header: 'Loan Name', key: 'loanName', width: 24 },
    { header: 'Installment Number', key: 'installmentNumber', width: 19 },
    { header: 'Due Date', key: 'dueDate', width: 15 },
    { header: 'Expected Amount', key: 'expectedAmount', width: 18 },
    { header: 'Paid Amount', key: 'paidAmount', width: 16 },
    { header: 'Remaining Amount', key: 'remainingAmount', width: 18 },
    { header: 'Payment Status', key: 'paymentStatus', width: 18 },
  ];

  let sumExpected = 0;
  let sumSchedPaid = 0;
  let sumSchedRem = 0;

  loansWithDetails.forEach((item) => {
    const lender = sanitizeSpreadsheetText(item.loan.lenderName);
    (item.schedule || []).forEach((inst) => {
      sumExpected += inst.expectedPayment;
      sumSchedPaid += inst.amountPaid;
      sumSchedRem += inst.remainingAmount;

      const row = scheduleSheet.addRow({
        loanName: lender,
        installmentNumber: inst.installmentNumber,
        dueDate: inst.dueDate ? new Date(inst.dueDate) : null,
        expectedAmount: inst.expectedPayment,
        paidAmount: inst.amountPaid,
        remainingAmount: inst.remainingAmount,
        paymentStatus: sanitizeSpreadsheetText(inst.status),
      });

      if (row.getCell('dueDate').value) {
        row.getCell('dueDate').numFmt = DATE_FORMAT;
      }
      row.getCell('expectedAmount').numFmt = CURRENCY_FORMAT;
      row.getCell('paidAmount').numFmt = CURRENCY_FORMAT;
      row.getCell('remainingAmount').numFmt = CURRENCY_FORMAT;
    });
  });

  const schedTotalRow = scheduleSheet.addRow({
    loanName: 'TOTAL SCHEDULE',
    installmentNumber: '',
    dueDate: '',
    expectedAmount: round2(sumExpected),
    paidAmount: round2(sumSchedPaid),
    remainingAmount: round2(sumSchedRem),
    paymentStatus: '',
  });
  schedTotalRow.eachCell((cell, colNumber) => {
    cell.fill = TOTAL_FILL;
    cell.font = TOTAL_FONT;
    if ([4, 5, 6].includes(colNumber)) {
      cell.numFmt = CURRENCY_FORMAT;
    }
  });
  styleHeaderAndFreeze(scheduleSheet, 7);

  // =========================================================
  // Sheet 4 - Financial Overview
  // =========================================================
  const overviewSheet = workbook.addWorksheet('Financial Overview');
  overviewSheet.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 24 },
    { header: 'Notes', key: 'notes', width: 44 },
  ];

  const { debtOverview, dtiAnalysis, healthScore } = evaluation;

  const overviewRows = [
    {
      metric: 'Total Borrowed',
      value: debtOverview.totalOriginalBorrowed,
      numFmt: CURRENCY_FORMAT,
      notes: `${debtOverview.totalLoans} total recorded loan(s)`,
    },
    {
      metric: 'Total Repaid',
      value: debtOverview.totalPaid,
      numFmt: CURRENCY_FORMAT,
      notes: 'Sum of actual recorded repayments',
    },
    {
      metric: 'Outstanding Debt',
      value: debtOverview.totalOutstandingDebt,
      numFmt: CURRENCY_FORMAT,
      notes: `${debtOverview.activeLoansCount} active, ${debtOverview.completedLoansCount} completed`,
    },
    {
      metric: 'Total Interest',
      value: debtOverview.totalInterestBurden,
      numFmt: CURRENCY_FORMAT,
      notes: `Additional charges: ${round2(debtOverview.totalAdditionalCharges)}`,
    },
    {
      metric: 'Monthly Obligations',
      value: debtOverview.monthlyRepaymentObligations,
      numFmt: CURRENCY_FORMAT,
      notes: 'Normalized monthly payments for active/overdue loans',
    },
    {
      metric: 'Financial Health Score',
      value:
        healthScore.status === 'calculated'
          ? `${healthScore.score}/100 (${healthScore.category})`
          : 'Incomplete Profile',
      notes: 'Educational indicator only; not an official credit score',
    },
    {
      metric: 'DTI',
      value: dtiAnalysis.isIncomeProvided ? `${dtiAnalysis.dtiRatio}%` : 'Not Available',
      notes: dtiAnalysis.isIncomeProvided
        ? `${dtiAnalysis.burdenCategory} (Income: ${dtiAnalysis.monthlyIncome})`
        : 'Monthly income has not been provided',
    },
  ];

  overviewRows.forEach((item) => {
    const row = overviewSheet.addRow({
      metric: item.metric,
      value: item.value,
      notes: sanitizeSpreadsheetText(item.notes),
    });
    row.getCell('metric').font = { bold: true };
    if (item.numFmt && typeof item.value === 'number') {
      row.getCell('value').numFmt = item.numFmt;
    }
  });
  styleHeaderAndFreeze(overviewSheet, 3);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
};

module.exports = {
  generateCompleteFinancialExcel,
};
