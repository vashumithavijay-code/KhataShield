const PDFDocument = require('pdfkit');
const { round2 } = require('./loanCalculatorService');
const { HEALTH_DISCLAIMER } = require('./financialHealthService');
const { RISK_DISCLAIMER } = require('./riskAssessmentService');

const COLORS = {
  navy: '#0B1324',
  navyLight: '#162038',
  teal: '#0D9488',
  emerald: '#059669',
  amber: '#D97706',
  red: '#DC2626',
  slateDark: '#1E293B',
  slateMuted: '#64748B',
  border: '#CBD5E1',
  rowAlt: '#F8FAFC',
  white: '#FFFFFF',
};

// PDFKit standard Helvetica uses WinAnsi encoding; "Rs." renders cleanly without missing-glyph boxes
const formatPdfCurrency = (val) => {
  const num = round2(Number(val) || 0);
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatPdfDate = (val) => {
  if (!val) return '—';
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const createPdfBuffer = (buildFn) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 42,
      bufferPages: true,
      info: {
        Title: 'KhataShield Financial Report',
        Author: 'KhataShield',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    try {
      buildFn(doc);
      // Add page numbers across all buffered pages
      const pageRange = doc.bufferedPageRange();
      for (let i = 0; i < pageRange.count; i += 1) {
        doc.switchToPage(i);
        doc
          .fontSize(8)
          .fillColor(COLORS.slateMuted)
          .text(
            `KhataShield | Know Your Loan Before It Owns You. | Page ${i + 1} of ${pageRange.count}`,
            42,
            doc.page.height - 28,
            { align: 'center', width: doc.page.width - 84 }
          );
      }
      doc.end();
    } catch (err) {
      reject(err);
    }
  });

const ensureSpace = (doc, neededHeight = 60) => {
  if (doc.y + neededHeight > doc.page.height - 48) {
    doc.addPage();
    doc.y = 42;
    return true;
  }
  return false;
};

const drawHeader = (doc, title, subtitle, user) => {
  const pageWidth = doc.page.width - 84;
  doc.rect(42, 36, pageWidth, 72).fill(COLORS.navy);

  // Vector KhataShield Emblem
  doc.save();
  doc.roundedRect(56, 50, 32, 32, 7).fill(COLORS.teal);
  doc
    .moveTo(65, 66)
    .lineTo(70, 71)
    .lineTo(80, 60)
    .lineWidth(2.6)
    .strokeColor(COLORS.white)
    .stroke();
  doc.restore();

  doc
    .fontSize(17)
    .font('Helvetica-Bold')
    .fillColor(COLORS.white)
    .text('KhataShield', 98, 48);

  doc
    .fontSize(9)
    .font('Helvetica')
    .fillColor('#94A3B8')
    .text('Know Your Loan Before It Owns You.', 98, 69);

  doc
    .fontSize(11)
    .font('Helvetica-Bold')
    .fillColor('#5EEAD4')
    .text(title, 42, 48, { width: pageWidth - 14, align: 'right' });

  doc
    .fontSize(8.5)
    .font('Helvetica')
    .fillColor('#CBD5E1')
    .text(`Generated: ${formatPdfDate(new Date())}`, 42, 66, {
      width: pageWidth - 14,
      align: 'right',
    })
    .text(`Borrower: ${user?.name || 'Authenticated User'} (${user?.email || ''})`, 42, 79, {
      width: pageWidth - 14,
      align: 'right',
    });

  doc.y = 122;
  if (subtitle) {
    doc.fontSize(9.5).font('Helvetica').fillColor(COLORS.slateMuted).text(subtitle, 42);
    doc.moveDown(0.5);
  }
};

const drawSectionTitle = (doc, title) => {
  ensureSpace(doc, 38);
  doc.moveDown(0.35);
  const startY = doc.y;
  doc.fontSize(12).font('Helvetica-Bold').fillColor(COLORS.navy).text(title, 42, startY);
  doc
    .moveTo(42, doc.y + 3)
    .lineTo(doc.page.width - 42, doc.y + 3)
    .lineWidth(1)
    .strokeColor(COLORS.teal)
    .stroke();
  doc.y += 10;
};

const drawKeyValueGrid = (doc, items = []) => {
  const pageWidth = doc.page.width - 84;
  const colWidth = (pageWidth - 12) / 2;

  for (let i = 0; i < items.length; i += 2) {
    ensureSpace(doc, 40);
    const y = doc.y;
    const left = items[i];
    const right = items[i + 1];

    [left, right].forEach((entry, colIdx) => {
      if (!entry) return;
      const x = 42 + colIdx * (colWidth + 12);
      doc.roundedRect(x, y, colWidth, 34, 5).fillAndStroke(COLORS.rowAlt, COLORS.border);
      doc
        .fontSize(7.8)
        .font('Helvetica')
        .fillColor(COLORS.slateMuted)
        .text(entry.label, x + 9, y + 6, { width: colWidth - 18 });
      doc
        .fontSize(10.5)
        .font('Helvetica-Bold')
        .fillColor(COLORS.navy)
        .text(String(entry.value), x + 9, y + 17, { width: colWidth - 18 });
    });

    doc.y = y + 40;
  }
};

const drawTable = (doc, headers, rows, colWidths) => {
  const startX = 42;
  const tableWidth = colWidths.reduce((s, w) => s + w, 0);

  const renderHeaderRow = () => {
    const y = doc.y;
    doc.rect(startX, y, tableWidth, 22).fill(COLORS.navy);
    let x = startX;
    headers.forEach((header, idx) => {
      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor(COLORS.white)
        .text(header, x + 5, y + 6, { width: colWidths[idx] - 10, ellipsis: true });
      x += colWidths[idx];
    });
    doc.y = y + 22;
  };

  ensureSpace(doc, 46);
  renderHeaderRow();

  if (rows.length === 0) {
    const y = doc.y;
    doc.rect(startX, y, tableWidth, 22).fillAndStroke(COLORS.rowAlt, COLORS.border);
    doc
      .fontSize(8.5)
      .font('Helvetica')
      .fillColor(COLORS.slateMuted)
      .text('No records available.', startX + 8, y + 6);
    doc.y = y + 26;
    return;
  }

  rows.forEach((row, rowIdx) => {
    if (ensureSpace(doc, 24)) {
      renderHeaderRow();
    }
    const y = doc.y;
    const fill = rowIdx % 2 === 1 ? COLORS.rowAlt : COLORS.white;
    doc.rect(startX, y, tableWidth, 20).fillAndStroke(fill, '#E2E8F0');

    let x = startX;
    row.forEach((cell, idx) => {
      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor(COLORS.slateDark)
        .text(String(cell ?? '—'), x + 5, y + 5.5, {
          width: colWidths[idx] - 10,
          ellipsis: true,
        });
      x += colWidths[idx];
    });
    doc.y = y + 20;
  });

  doc.y += 6;
};

/**
 * Draws a crisp horizontal bar chart directly with PDFKit vector shapes.
 */
const drawHorizontalBarChart = (doc, title, bars = []) => {
  if (bars.length === 0) return;
  drawSectionTitle(doc, title);

  const maxValue = Math.max(1, ...bars.map((b) => Number(b.value) || 0));
  const labelWidth = 140;
  const valueLabelWidth = 90;
  const maxBarWidth = doc.page.width - 84 - labelWidth - valueLabelWidth;

  bars.slice(0, 8).forEach((bar) => {
    ensureSpace(doc, 24);
    const y = doc.y;
    const val = Number(bar.value) || 0;
    const width = Math.max(2, (val / maxValue) * maxBarWidth);

    doc
      .fontSize(8.2)
      .font('Helvetica')
      .fillColor(COLORS.slateDark)
      .text(bar.label, 42, y + 3, { width: labelWidth - 8, ellipsis: true });

    doc
      .roundedRect(42 + labelWidth, y + 3, maxBarWidth, 10, 3)
      .fill('#E2E8F0');
    doc
      .roundedRect(42 + labelWidth, y + 3, width, 10, 3)
      .fill(bar.color || COLORS.teal);

    doc
      .fontSize(8.2)
      .font('Helvetica-Bold')
      .fillColor(COLORS.navy)
      .text(bar.displayValue || formatPdfCurrency(val), 42 + labelWidth + maxBarWidth + 8, y + 3, {
        width: valueLabelWidth - 8,
        align: 'right',
      });

    doc.y = y + 20;
  });
};

/**
 * MODULE 1: Individual Loan Statement PDF
 */
const generateLoanStatementPdf = ({ user, loan, calculation, riskAssessment, repaymentSummary, schedule, repayments }) =>
  createPdfBuffer((doc) => {
    drawHeader(
      doc,
      'Individual Loan Statement',
      `Statement for ${loan.lenderName} (${loan.loanDurationValue} ${loan.loanDurationUnit}, ${loan.repaymentFrequency})`,
      user
    );

    drawSectionTitle(doc, 'Loan Overview & Repayment Status');
    drawKeyValueGrid(doc, [
      { label: 'Lender Name', value: loan.lenderName },
      { label: 'Loan Start Date', value: formatPdfDate(loan.loanDate) },
      { label: 'Original Principal', value: formatPdfCurrency(calculation.principalAmount) },
      {
        label: 'Interest Rate / Method',
        value:
          loan.interestInputType === 'rate'
            ? `${loan.interestRate}% (${loan.interestRatePeriod}) - ${loan.interestMethod}`
            : `Flat/Fixed (${loan.interestMethod})`,
      },
      { label: 'All-In Effective Annual Rate', value: `${calculation.allInEffectiveAnnualRate}%` },
      { label: 'Total Interest + Charges', value: `${formatPdfCurrency(calculation.totalInterest)} + ${formatPdfCurrency(calculation.additionalCharges)}` },
      { label: 'Total Repayment Due', value: formatPdfCurrency(repaymentSummary.totalRepaymentDue) },
      { label: 'Amount Already Paid', value: formatPdfCurrency(repaymentSummary.totalPaid) },
      { label: 'Outstanding Balance', value: formatPdfCurrency(repaymentSummary.remainingBalance) },
      { label: 'Repayment Progress & Status', value: `${repaymentSummary.progressPercentage}% (${loan.repaymentStatus.toUpperCase()})` },
    ]);

    drawSectionTitle(doc, 'Risk Assessment Summary');
    drawKeyValueGrid(doc, [
      { label: 'Risk Score & Category', value: `${riskAssessment.riskScore}/100 (${riskAssessment.riskCategory})` },
      { label: 'Terms Documentation', value: String(loan.termsClarity || 'clear').replace('_', ' ') },
    ]);
    doc.fontSize(8).font('Helvetica').fillColor(COLORS.slateMuted).text(RISK_DISCLAIMER, 42);
    doc.moveDown(0.5);

    drawSectionTitle(doc, 'Installment Schedule');
    drawTable(
      doc,
      ['#', 'Due Date', 'Expected', 'Paid', 'Remaining', 'Status'],
      schedule.map((row) => [
        `#${row.installmentNumber}`,
        formatPdfDate(row.dueDate),
        formatPdfCurrency(row.expectedPayment),
        formatPdfCurrency(row.amountPaid),
        formatPdfCurrency(row.remainingAmount),
        row.status,
      ]),
      [42, 90, 95, 95, 95, 94]
    );

    drawSectionTitle(doc, 'Recorded Payment History');
    drawTable(
      doc,
      ['Payment Date', 'Amount Paid', 'Method', 'Reference', 'Notes'],
      repayments.map((rep) => [
        formatPdfDate(rep.paymentDate),
        formatPdfCurrency(rep.amount),
        rep.paymentMethod,
        rep.transactionReference || '—',
        rep.notes || '—',
      ]),
      [90, 95, 85, 110, 131]
    );
  });

/**
 * MODULE 2: Repayment History PDF
 */
const generateRepaymentHistoryPdf = ({ user, overview, repayments, loanSchedulesSummary, rangeLabel }) =>
  createPdfBuffer((doc) => {
    drawHeader(
      doc,
      'Repayment History Report',
      `Scope: ${rangeLabel || 'All Time'}`,
      user
    );

    drawSectionTitle(doc, 'Repayment & Installment Summary');
    drawKeyValueGrid(doc, [
      { label: 'Total Amount Due', value: formatPdfCurrency(overview.totalAmountDue) },
      { label: 'Total Amount Paid', value: formatPdfCurrency(overview.totalAmountPaid) },
      { label: 'Remaining Balance', value: formatPdfCurrency(overview.outstandingBalance) },
      { label: 'Total Installments', value: overview.totalInstallments },
      { label: 'Paid / Partially Paid', value: `${overview.paidCount} Paid / ${overview.partiallyPaidCount} Partial` },
      { label: 'Pending / Overdue', value: `${overview.pendingCount} Pending / ${overview.overdueCount} Overdue` },
    ]);

    drawSectionTitle(doc, 'Loan-Wise Remaining Balances');
    drawTable(
      doc,
      ['Lender', 'Total Due', 'Paid', 'Remaining', 'Progress'],
      loanSchedulesSummary.map((item) => [
        item.lenderName,
        formatPdfCurrency(item.totalDue),
        formatPdfCurrency(item.totalPaid),
        formatPdfCurrency(item.remainingBalance),
        `${item.progressPercentage}%`,
      ]),
      [140, 95, 95, 95, 86]
    );

    drawSectionTitle(doc, 'Recorded Payments Ledger');
    drawTable(
      doc,
      ['Date', 'Loan / Lender', 'Amount', 'Method', 'Reference'],
      repayments.map((rep) => [
        formatPdfDate(rep.paymentDate),
        rep.loan?.lenderName || 'Loan',
        formatPdfCurrency(rep.amount),
        rep.paymentMethod,
        rep.transactionReference || '—',
      ]),
      [85, 135, 95, 85, 111]
    );
  });

/**
 * MODULE 3: Financial Health PDF
 */
const generateFinancialHealthPdf = ({ user, evaluation, debtPlan }) =>
  createPdfBuffer((doc) => {
    const { debtOverview, dtiAnalysis, healthScore, recommendations } = evaluation;
    const plan = debtPlan?.selectedPlan;

    drawHeader(
      doc,
      'Financial Health Report',
      'Educational financial wellness, Debt-to-Income analysis, and debt-free projection',
      user
    );

    drawSectionTitle(doc, 'Financial Health Score & Debt-to-Income');
    drawKeyValueGrid(doc, [
      {
        label: 'Financial Health Score',
        value:
          healthScore.status === 'calculated'
            ? `${healthScore.score}/100 (${healthScore.category})`
            : 'Incomplete Profile (Monthly income missing)',
      },
      {
        label: 'Debt-to-Income (DTI) Ratio',
        value: dtiAnalysis.isIncomeProvided
          ? `${dtiAnalysis.dtiRatio}% (${dtiAnalysis.burdenCategory})`
          : 'Not available (Monthly income not provided)',
      },
      {
        label: 'Monthly Gross Income',
        value: dtiAnalysis.isIncomeProvided
          ? formatPdfCurrency(dtiAnalysis.monthlyIncome)
          : 'Not provided',
      },
      {
        label: 'Monthly Repayment Obligations',
        value: formatPdfCurrency(dtiAnalysis.monthlyRepaymentObligations),
      },
    ]);

    drawSectionTitle(doc, 'Portfolio Debt Overview');
    drawKeyValueGrid(doc, [
      { label: 'Total Borrowed', value: formatPdfCurrency(debtOverview.totalOriginalBorrowed) },
      { label: 'Total Repaid', value: formatPdfCurrency(debtOverview.totalPaid) },
      { label: 'Outstanding Debt', value: formatPdfCurrency(debtOverview.totalOutstandingDebt) },
      { label: 'Total Interest Burden', value: formatPdfCurrency(debtOverview.totalInterestBurden) },
      {
        label: 'Active / Completed Loans',
        value: `${debtOverview.activeLoansCount} Active / ${debtOverview.completedLoansCount} Completed`,
      },
      {
        label: 'Debt-Free Estimate (Avalanche)',
        value:
          debtOverview.totalOutstandingDebt > 0 && plan
            ? `${plan.monthsToDebtFree} month(s) (${formatPdfDate(plan.projectedDebtFreeDate)})`
            : 'Debt-Free',
      },
    ]);

    drawSectionTitle(doc, 'Smart Financial Recommendations');
    drawTable(
      doc,
      ['Priority', 'Recommendation', 'Suggested Action'],
      recommendations.map((rec) => [
        String(rec.priority || '').toUpperCase(),
        `${rec.title}: ${rec.explanation}`,
        rec.action,
      ]),
      [65, 255, 191]
    );

    ensureSpace(doc, 40);
    doc.fontSize(8.2).font('Helvetica-Bold').fillColor(COLORS.navy).text('Disclaimer:', 42);
    doc.fontSize(8).font('Helvetica').fillColor(COLORS.slateMuted).text(HEALTH_DISCLAIMER, 42);
  });

/**
 * MODULE 4: Advanced Analytics PDF
 */
const generateAnalyticsPdf = ({ user, overview, comparison, insights }) =>
  createPdfBuffer((doc) => {
    const summary = overview.summary;

    drawHeader(
      doc,
      'Advanced Analytics & Loan Intelligence Report',
      `Date Range: ${overview.rangeLabel}`,
      user
    );

    drawSectionTitle(doc, 'Portfolio Analytics Summary');
    drawKeyValueGrid(doc, [
      { label: 'Total Borrowed', value: formatPdfCurrency(summary.totalBorrowedAmount) },
      { label: 'Total Outstanding Debt', value: formatPdfCurrency(summary.totalOutstandingDebt) },
      { label: 'Total Amount Repaid', value: formatPdfCurrency(summary.totalAmountRepaid) },
      { label: 'Total Interest Burden', value: formatPdfCurrency(summary.totalInterestBurden) },
      { label: 'Monthly Obligations', value: formatPdfCurrency(summary.monthlyRepaymentObligations) },
      { label: 'Active / Completed', value: `${summary.activeLoansCount} Active / ${summary.completedLoansCount} Completed` },
    ]);

    drawHorizontalBarChart(
      doc,
      'Monthly Borrowing Trends (Principal)',
      (overview.charts?.borrowingTrends || []).map((t) => ({
        label: t.label,
        value: t.principalBorrowed,
        color: '#0284C7',
      }))
    );

    drawHorizontalBarChart(
      doc,
      'Monthly Repayment Trends (Actual Paid)',
      (overview.charts?.repaymentTrends || []).map((t) => ({
        label: t.label,
        value: t.amountPaid,
        color: COLORS.emerald,
      }))
    );

    drawHorizontalBarChart(
      doc,
      'Outstanding Debt Distribution by Loan',
      (overview.charts?.outstandingDistribution || []).map((d) => ({
        label: d.lenderName,
        value: d.outstandingBalance,
        color: COLORS.teal,
      }))
    );

    drawSectionTitle(doc, 'Loan Comparison & Principal vs. Interest');
    drawTable(
      doc,
      ['Lender', 'Principal', 'All-In EAR', 'Interest', 'Paid', 'Outstanding', 'Progress'],
      (comparison.loans || []).map((row) => [
        row.lenderName,
        formatPdfCurrency(row.principalAmount),
        `${row.effectiveAnnualRate}%`,
        formatPdfCurrency(row.totalInterestBurden),
        formatPdfCurrency(row.amountPaid),
        formatPdfCurrency(row.outstandingBalance),
        `${row.repaymentProgress}%`,
      ]),
      [105, 72, 56, 68, 70, 78, 62]
    );

    drawSectionTitle(doc, 'Financial Insights');
    drawTable(
      doc,
      ['Priority', 'Insight', 'Suggested Action'],
      (insights || []).map((ins) => [ins.priority, `${ins.title} — ${ins.description}`, ins.suggestedAction]),
      [60, 260, 191]
    );
  });

/**
 * MODULE 6 (Option 1): Complete Financial Report PDF
 */
const generateCompleteFinancialPdf = ({
  user,
  overview,
  evaluation,
  comparison,
  repayments,
  debtPlan,
  insights,
}) =>
  createPdfBuffer((doc) => {
    const summary = overview.summary;
    const { dtiAnalysis, healthScore } = evaluation;

    drawHeader(
      doc,
      'Complete Financial Report',
      `Scope: ${overview.rangeLabel} | Comprehensive Loans, Repayments, Health & Analytics`,
      user
    );

    drawSectionTitle(doc, 'Executive Financial Summary');
    drawKeyValueGrid(doc, [
      { label: 'Total Borrowed', value: formatPdfCurrency(summary.totalBorrowedAmount) },
      { label: 'Total Amount Repaid', value: formatPdfCurrency(summary.totalAmountRepaid) },
      { label: 'Total Outstanding Debt', value: formatPdfCurrency(summary.totalOutstandingDebt) },
      { label: 'Total Interest Burden', value: formatPdfCurrency(summary.totalInterestBurden) },
      { label: 'Monthly Obligations', value: formatPdfCurrency(summary.monthlyRepaymentObligations) },
      {
        label: 'Financial Health & DTI',
        value:
          healthScore.status === 'calculated'
            ? `${healthScore.score}/100 (${healthScore.category}) | DTI ${dtiAnalysis.dtiRatio}%`
            : 'Incomplete Profile (Income not set)',
      },
    ]);

    drawHorizontalBarChart(
      doc,
      'Outstanding Debt Distribution',
      (overview.charts?.outstandingDistribution || []).map((d) => ({
        label: d.lenderName,
        value: d.outstandingBalance,
        color: COLORS.teal,
      }))
    );

    drawSectionTitle(doc, 'Loan Portfolio Comparison');
    drawTable(
      doc,
      ['Lender', 'Principal', 'All-In EAR', 'Total Due', 'Paid', 'Remaining', 'Status'],
      (comparison.loans || []).map((row) => [
        row.lenderName,
        formatPdfCurrency(row.principalAmount),
        `${row.effectiveAnnualRate}%`,
        formatPdfCurrency(row.totalRepayment),
        formatPdfCurrency(row.amountPaid),
        formatPdfCurrency(row.outstandingBalance),
        row.repaymentStatus,
      ]),
      [105, 70, 56, 72, 70, 74, 64]
    );

    drawSectionTitle(doc, 'Recent Repayment History');
    drawTable(
      doc,
      ['Date', 'Loan / Lender', 'Amount Paid', 'Method', 'Reference'],
      repayments.slice(0, 25).map((rep) => [
        formatPdfDate(rep.paymentDate),
        rep.loan?.lenderName || 'Loan',
        formatPdfCurrency(rep.amount),
        rep.paymentMethod,
        rep.transactionReference || '—',
      ]),
      [85, 140, 95, 85, 106]
    );

    drawSectionTitle(doc, 'Debt-Free Forecast & Insights');
    const plan = debtPlan?.selectedPlan;
    doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor(COLORS.slateDark)
      .text(
        plan && summary.totalOutstandingDebt > 0
          ? `Baseline Avalanche projection: ${plan.monthsToDebtFree} month(s), estimated debt-free date ${formatPdfDate(plan.projectedDebtFreeDate)}.`
          : 'No active outstanding debt balances to project.',
        42
      );
    doc.moveDown(0.4);

    drawTable(
      doc,
      ['Priority', 'Insight', 'Action'],
      (insights || []).map((ins) => [ins.priority, ins.description, ins.suggestedAction]),
      [60, 260, 191]
    );

    ensureSpace(doc, 38);
    doc.fontSize(8).font('Helvetica').fillColor(COLORS.slateMuted).text(HEALTH_DISCLAIMER, 42);
  });

module.exports = {
  generateLoanStatementPdf,
  generateRepaymentHistoryPdf,
  generateFinancialHealthPdf,
  generateAnalyticsPdf,
  generateCompleteFinancialPdf,
  formatPdfCurrency,
};
