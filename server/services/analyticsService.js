const { round2 } = require('./loanCalculatorService');
const { assessLoanRisk } = require('./riskAssessmentService');
const { buildRepaymentScheduleAndSummary } = require('./repaymentService');
const { simulateDebtFreePlan } = require('./debtPlannerService');

const RANGE_LABELS = {
  '30d': 'Last 30 Days',
  '3m': 'Last 3 Months',
  '6m': 'Last 6 Months',
  '12m': 'Last 12 Months',
  all: 'All Time',
};

const resolveDateRangeCutoff = (range, referenceDate = new Date()) => {
  const cutoff = new Date(referenceDate);
  switch (range) {
    case '30d':
      cutoff.setDate(cutoff.getDate() - 30);
      return cutoff;
    case '3m':
      cutoff.setMonth(cutoff.getMonth() - 3);
      return cutoff;
    case '6m':
      cutoff.setMonth(cutoff.getMonth() - 6);
      return cutoff;
    case '12m':
      cutoff.setMonth(cutoff.getMonth() - 12);
      return cutoff;
    case 'all':
    default:
      return null;
  }
};

const getMonthKeyAndLabel = (dateInput) => {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) {
    return { key: '0000-00', label: 'Unknown' };
  }
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  return { key: `${year}-${month}`, label };
};

/**
 * Evaluates all loans with their recorded repayments so downstream analytics share one source of truth.
 */
const enrichAllLoans = (loans = [], repayments = [], referenceDate = new Date()) => {
  const repaymentsByLoan = new Map();
  repayments.forEach((rep) => {
    const key = rep.loan?.toString ? rep.loan.toString() : String(rep.loan);
    const list = repaymentsByLoan.get(key) || [];
    list.push(rep);
    repaymentsByLoan.set(key, list);
  });

  return loans.map((loanDoc) => {
    const loan = loanDoc.toObject ? loanDoc.toObject() : loanDoc;
    const loanReps = repaymentsByLoan.get(loan._id.toString()) || [];
    const { calculation, repaymentSummary, schedule, scheduleSummary } =
      buildRepaymentScheduleAndSummary(loan, loanReps, referenceDate);
    const riskAssessment = assessLoanRisk(loan, calculation);

    const isCompleted =
      loan.repaymentStatus === 'completed' || repaymentSummary.remainingBalance <= 0.01;

    return {
      loan,
      loanId: loan._id.toString(),
      calculation,
      repaymentSummary,
      schedule,
      scheduleSummary,
      riskAssessment,
      isCompleted,
    };
  });
};

const filterByCutoff = (items, dateField, cutoff) => {
  if (!cutoff) return items;
  return items.filter((item) => new Date(item[dateField]) >= cutoff);
};

/**
 * Builds monthly borrowing trend series chronologically.
 */
const buildBorrowingTrends = (loans = [], repayments = [], range = 'all', referenceDate = new Date()) => {
  const cutoff = resolveDateRangeCutoff(range, referenceDate);
  const filteredLoans = filterByCutoff(loans, 'loanDate', cutoff);
  const enriched = enrichAllLoans(filteredLoans, repayments, referenceDate);

  const monthMap = new Map();
  enriched.forEach((item) => {
    const { key, label } = getMonthKeyAndLabel(item.loan.loanDate);
    const existing = monthMap.get(key) || {
      monthKey: key,
      label,
      principalBorrowed: 0,
      totalInterest: 0,
      totalRepaymentDue: 0,
      loanCount: 0,
    };
    existing.principalBorrowed = round2(
      existing.principalBorrowed + item.calculation.principalAmount
    );
    existing.totalInterest = round2(existing.totalInterest + item.calculation.totalInterest);
    existing.totalRepaymentDue = round2(
      existing.totalRepaymentDue + item.repaymentSummary.totalRepaymentDue
    );
    existing.loanCount += 1;
    monthMap.set(key, existing);
  });

  return {
    range,
    rangeLabel: RANGE_LABELS[range] || RANGE_LABELS.all,
    trends: Array.from(monthMap.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey)
    ),
  };
};

/**
 * Builds monthly repayment trend series from actual recorded repayments chronologically.
 */
const buildRepaymentTrends = (repayments = [], range = 'all', referenceDate = new Date()) => {
  const cutoff = resolveDateRangeCutoff(range, referenceDate);
  const filteredReps = filterByCutoff(repayments, 'paymentDate', cutoff);

  const monthMap = new Map();
  filteredReps.forEach((rep) => {
    const { key, label } = getMonthKeyAndLabel(rep.paymentDate);
    const existing = monthMap.get(key) || {
      monthKey: key,
      label,
      amountPaid: 0,
      paymentCount: 0,
    };
    existing.amountPaid = round2(existing.amountPaid + (Number(rep.amount) || 0));
    existing.paymentCount += 1;
    monthMap.set(key, existing);
  });

  return {
    range,
    rangeLabel: RANGE_LABELS[range] || RANGE_LABELS.all,
    trends: Array.from(monthMap.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey)
    ),
  };
};

/**
 * Builds complete overview metrics + chart datasets scoped to the requested date range.
 */
const buildAnalyticsOverview = (loans = [], repayments = [], range = 'all', referenceDate = new Date()) => {
  const cutoff = resolveDateRangeCutoff(range, referenceDate);
  const filteredLoans = filterByCutoff(loans, 'loanDate', cutoff);
  const filteredRepayments = filterByCutoff(repayments, 'paymentDate', cutoff);

  const enrichedLoans = enrichAllLoans(filteredLoans, repayments, referenceDate);

  let totalBorrowedAmount = 0;
  let totalOutstandingDebt = 0;
  let totalInterestBurden = 0;
  let totalAdditionalCharges = 0;
  let monthlyRepaymentObligations = 0;
  let activeLoansCount = 0;
  let completedLoansCount = 0;
  let overdueLoansCount = 0;

  const outstandingDistribution = [];
  const interestBurdenByLoan = [];
  const principalVsInterest = [];
  const repaymentProgressList = [];

  enrichedLoans.forEach((item) => {
    const { loan, calculation, repaymentSummary, scheduleSummary, isCompleted } = item;

    totalBorrowedAmount += calculation.principalAmount;
    totalInterestBurden += calculation.totalInterest;
    totalAdditionalCharges += calculation.additionalCharges;

    if (isCompleted) {
      completedLoansCount += 1;
    } else {
      activeLoansCount += 1;
      totalOutstandingDebt += repaymentSummary.remainingBalance;
      monthlyRepaymentObligations += Math.min(
        repaymentSummary.remainingBalance,
        calculation.repaymentBreakdown.monthly || 0
      );
      if (loan.repaymentStatus === 'overdue' || scheduleSummary.overdueCount > 0) {
        overdueLoansCount += 1;
      }

      outstandingDistribution.push({
        id: item.loanId,
        lenderName: loan.lenderName,
        outstandingBalance: repaymentSummary.remainingBalance,
      });
    }

    interestBurdenByLoan.push({
      id: item.loanId,
      lenderName: loan.lenderName,
      totalInterest: calculation.totalInterest,
      additionalCharges: calculation.additionalCharges,
      effectiveAnnualRate: calculation.allInEffectiveAnnualRate,
    });

    principalVsInterest.push({
      id: item.loanId,
      lenderName: loan.lenderName,
      principalAmount: calculation.principalAmount,
      totalInterest: calculation.totalInterest,
      additionalCharges: calculation.additionalCharges,
    });

    repaymentProgressList.push({
      id: item.loanId,
      lenderName: loan.lenderName,
      totalPaid: repaymentSummary.totalPaid,
      totalRepaymentDue: repaymentSummary.totalRepaymentDue,
      remainingBalance: repaymentSummary.remainingBalance,
      progressPercentage: isCompleted ? 100 : repaymentSummary.progressPercentage,
      isCompleted,
    });
  });

  const totalAmountRepaid = round2(
    filteredRepayments.reduce((sum, rep) => sum + (Number(rep.amount) || 0), 0)
  );

  const borrowingTrends = buildBorrowingTrends(loans, repayments, range, referenceDate).trends;
  const repaymentTrends = buildRepaymentTrends(repayments, range, referenceDate).trends;

  return {
    range,
    rangeLabel: RANGE_LABELS[range] || RANGE_LABELS.all,
    summary: {
      totalLoans: enrichedLoans.length,
      totalBorrowedAmount: round2(totalBorrowedAmount),
      totalOutstandingDebt: round2(totalOutstandingDebt),
      totalAmountRepaid,
      totalInterestBurden: round2(totalInterestBurden),
      totalAdditionalCharges: round2(totalAdditionalCharges),
      monthlyRepaymentObligations: round2(monthlyRepaymentObligations),
      activeLoansCount,
      completedLoansCount,
      overdueLoansCount,
    },
    charts: {
      borrowingTrends,
      repaymentTrends,
      outstandingDistribution,
      interestBurdenByLoan: interestBurdenByLoan.sort(
        (a, b) => b.totalInterest - a.totalInterest
      ),
      principalVsInterest,
      repaymentProgressList,
    },
  };
};

/**
 * Builds intelligent loan-by-loan comparison and highlights key risk/burden leaders.
 */
const buildLoanComparison = (loans = [], repayments = [], range = 'all', referenceDate = new Date()) => {
  const cutoff = resolveDateRangeCutoff(range, referenceDate);
  const filteredLoans = filterByCutoff(loans, 'loanDate', cutoff);
  const enriched = enrichAllLoans(filteredLoans, repayments, referenceDate);

  const comparisonRows = enriched.map((item) => {
    const { loan, calculation, repaymentSummary, scheduleSummary, riskAssessment, isCompleted } = item;
    const isOverdue = !isCompleted && (loan.repaymentStatus === 'overdue' || scheduleSummary.overdueCount > 0);

    return {
      id: item.loanId,
      lenderName: loan.lenderName,
      loanDate: loan.loanDate,
      durationLabel: `${loan.loanDurationValue} ${loan.loanDurationUnit}`,
      repaymentFrequency: loan.repaymentFrequency,
      interestMethod: loan.interestMethod,
      repaymentStatus: isCompleted ? 'completed' : loan.repaymentStatus,
      principalAmount: calculation.principalAmount,
      effectiveAnnualRate: calculation.allInEffectiveAnnualRate,
      nominalAnnualRate: calculation.nominalAnnualRate,
      totalRepayment: repaymentSummary.totalRepaymentDue,
      amountPaid: repaymentSummary.totalPaid,
      outstandingBalance: isCompleted ? 0 : repaymentSummary.remainingBalance,
      totalInterestBurden: calculation.totalInterest,
      additionalCharges: calculation.additionalCharges,
      repaymentProgress: isCompleted ? 100 : repaymentSummary.progressPercentage,
      overdueInstallmentsCount: isCompleted ? 0 : scheduleSummary.overdueCount,
      isOverdue,
      isCompleted,
      riskScore: riskAssessment.riskScore,
      riskCategory: riskAssessment.riskCategory,
    };
  });

  const activeRows = comparisonRows.filter((row) => !row.isCompleted);
  const highlightPool = activeRows.length > 0 ? activeRows : comparisonRows;

  const highestInterestLoan =
    highlightPool.length > 0
      ? [...highlightPool].sort((a, b) => b.effectiveAnnualRate - a.effectiveAnnualRate)[0]
      : null;

  const highestOutstandingLoan =
    activeRows.length > 0
      ? [...activeRows].sort((a, b) => b.outstandingBalance - a.outstandingBalance)[0]
      : null;

  const largestRemainingBurdenLoan =
    activeRows.length > 0
      ? [...activeRows].sort(
          (a, b) =>
            b.outstandingBalance + b.totalInterestBurden - (a.outstandingBalance + a.totalInterestBurden)
        )[0]
      : null;

  const overdueLoans = activeRows.filter((row) => row.isOverdue);
  const nearingCompletionLoans = activeRows.filter(
    (row) => row.repaymentProgress >= 70 && row.outstandingBalance > 0
  );

  return {
    range,
    rangeLabel: RANGE_LABELS[range] || RANGE_LABELS.all,
    loans: comparisonRows,
    highlights: {
      highestInterestLoan,
      highestOutstandingLoan,
      largestRemainingBurdenLoan,
      overdueLoans,
      nearingCompletionLoans,
    },
    comparisonNote:
      'Loans may have different durations and repayment frequencies. Use Effective Annual Rate (All-In EAR) and Total Repayment side-by-side rather than comparing raw monthly or flat quotes alone.',
  };
};

/**
 * Deterministic Financial Forecasting (non-mutating simulation).
 */
const buildFinancialForecast = (
  loans = [],
  repayments = [],
  extraMonthlyBudget = 1000,
  referenceDate = new Date()
) => {
  const enriched = enrichAllLoans(loans, repayments, referenceDate);
  const activeLoans = enriched.filter((item) => !item.isCompleted);

  const activeForPlanner = activeLoans.map((item) => ({
    id: item.loanId,
    lenderName: item.loan.lenderName,
    outstandingBalance: item.repaymentSummary.remainingBalance,
    effectiveAnnualRate: item.calculation.allInEffectiveAnnualRate,
    minimumMonthlyPayment: Math.max(
      1,
      round2(
        Math.min(
          item.repaymentSummary.remainingBalance,
          item.calculation.repaymentBreakdown.monthly || 1
        )
      )
    ),
  }));

  const currentTotalDue = round2(
    enriched.reduce((sum, item) => sum + item.repaymentSummary.totalRepaymentDue, 0)
  );
  const currentTotalPaid = round2(
    enriched.reduce((sum, item) => sum + item.repaymentSummary.totalPaid, 0)
  );
  const currentOutstandingDebt = round2(
    activeLoans.reduce((sum, item) => sum + item.repaymentSummary.remainingBalance, 0)
  );

  // Upcoming obligations in the next 30 days
  const thirtyDaysOut = new Date(referenceDate);
  thirtyDaysOut.setDate(thirtyDaysOut.getDate() + 30);
  const todayStart = new Date(referenceDate);
  todayStart.setHours(0, 0, 0, 0);

  const upcomingObligations = [];
  let upcoming30DayTotal = 0;

  activeLoans.forEach((item) => {
    item.schedule.forEach((row) => {
      const due = new Date(row.dueDate);
      if (row.remainingAmount > 0.01 && due >= todayStart && due <= thirtyDaysOut) {
        upcoming30DayTotal += row.remainingAmount;
        upcomingObligations.push({
          loanId: item.loanId,
          lenderName: item.loan.lenderName,
          installmentNumber: row.installmentNumber,
          dueDate: row.dueDate,
          amountDue: row.remainingAmount,
          status: row.status,
        });
      }
    });
  });

  upcomingObligations.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const currentPlanResult = simulateDebtFreePlan(activeForPlanner, {
    extraMonthlyBudget: 0,
    strategy: 'avalanche',
    referenceDate,
  });

  const extraPlanResult = simulateDebtFreePlan(activeForPlanner, {
    extraMonthlyBudget,
    strategy: 'avalanche',
    referenceDate,
  });

  const calcProjectedProgressAtMonth = (timeline, targetMonth) => {
    if (currentTotalDue <= 0) return 100;
    if (!timeline || timeline.length === 0) return 100;
    const entry =
      timeline.find((t) => t.month === targetMonth) || timeline[timeline.length - 1];
    const remainingAtMonth = entry ? entry.remainingDebt : 0;
    const projectedPaid = Math.max(0, currentTotalDue - remainingAtMonth);
    return round2(Math.min(100, (projectedPaid / currentTotalDue) * 100));
  };

  const progressForecast = [1, 3, 6, 12].map((month) => ({
    horizonLabel: `+${month} Month${month > 1 ? 's' : ''}`,
    month,
    currentBehaviorProgress: calcProjectedProgressAtMonth(
      currentPlanResult.selectedPlan.monthlyTimeline,
      month
    ),
    extraPaymentProgress: calcProjectedProgressAtMonth(
      extraPlanResult.selectedPlan.monthlyTimeline,
      month
    ),
  }));

  return {
    currentState: {
      currentTotalDue,
      currentTotalPaid,
      currentOutstandingDebt,
      activeLoansCount: activeLoans.length,
      upcoming30DayTotal: round2(upcoming30DayTotal),
      upcomingObligations: upcomingObligations.slice(0, 10),
    },
    currentBehaviorForecast: {
      monthlyPayment: currentPlanResult.selectedPlan.totalMonthlyPlannedPayment,
      monthsToDebtFree: currentPlanResult.selectedPlan.monthsToDebtFree,
      projectedDebtFreeDate: currentPlanResult.selectedPlan.projectedDebtFreeDate,
      timeline: currentPlanResult.selectedPlan.monthlyTimeline,
    },
    additionalPaymentForecast: {
      extraMonthlyBudget: round2(extraMonthlyBudget),
      monthlyPayment: extraPlanResult.selectedPlan.totalMonthlyPlannedPayment,
      monthsToDebtFree: extraPlanResult.selectedPlan.monthsToDebtFree,
      monthsSaved: Math.max(
        0,
        currentPlanResult.selectedPlan.monthsToDebtFree -
          extraPlanResult.selectedPlan.monthsToDebtFree
      ),
      projectedDebtFreeDate: extraPlanResult.selectedPlan.projectedDebtFreeDate,
      timeline: extraPlanResult.selectedPlan.monthlyTimeline,
    },
    progressForecast,
    assumptions: [
      'Forecasts are deterministic projections calculated from your current remaining loan balances and scheduled monthly obligations.',
      'Forecast simulations are read-only estimates and never modify actual MongoDB loans or repayment history.',
      'Additional-payment scenarios allocate extra monthly payments using the Debt Avalanche priority (highest effective annual rate first) while preserving minimum scheduled obligations.',
    ],
  };
};

/**
 * Generates deterministic, non-fabricated financial insights from real user loans and repayments.
 */
const buildAnalyticsInsights = (loans = [], repayments = [], referenceDate = new Date()) => {
  if (loans.length === 0) {
    return [];
  }

  const enriched = enrichAllLoans(loans, repayments, referenceDate);
  const activeLoans = enriched.filter((item) => !item.isCompleted);
  const completedLoans = enriched.filter((item) => item.isCompleted);
  const insights = [];

  const totalInterestAll = enriched.reduce(
    (sum, item) => sum + item.calculation.totalInterest,
    0
  );

  // 1. Highest-interest loan insight
  if (activeLoans.length > 0) {
    const highestEar = [...activeLoans].sort(
      (a, b) => b.calculation.allInEffectiveAnnualRate - a.calculation.allInEffectiveAnnualRate
    )[0];

    const interestShare =
      totalInterestAll > 0
        ? round2((highestEar.calculation.totalInterest / totalInterestAll) * 100)
        : 0;

    if (highestEar.calculation.allInEffectiveAnnualRate >= 36 || interestShare >= 40) {
      insights.push({
        title: 'High Interest Cost Driver Identified',
        description: `${highestEar.loan.lenderName} carries an effective annual rate of ${highestEar.calculation.allInEffectiveAnnualRate}% and accounts for ${interestShare}% of your total interest burden.`,
        priority: 'High',
        relevantLoan: {
          id: highestEar.loanId,
          lenderName: highestEar.loan.lenderName,
        },
        suggestedAction:
          'Prioritize extra payments on this loan using Debt Avalanche or explore lower-cost formal refinancing.',
        actionRoute: `/loans/${highestEar.loanId}/analysis`,
      });
    }
  }

  // 2. Overdue installments insight
  const overdueLoans = activeLoans.filter((item) => item.scheduleSummary.overdueCount > 0);
  if (overdueLoans.length > 0) {
    const worstOverdue = [...overdueLoans].sort(
      (a, b) => b.scheduleSummary.overdueCount - a.scheduleSummary.overdueCount
    )[0];

    insights.push({
      title: 'Overdue Installments Require Attention',
      description: `${worstOverdue.loan.lenderName} currently has ${worstOverdue.scheduleSummary.overdueCount} overdue scheduled installment(s) totaling ${worstOverdue.scheduleSummary.overdueAmount}.`,
      priority: 'High',
      relevantLoan: {
        id: worstOverdue.loanId,
        lenderName: worstOverdue.loan.lenderName,
      },
      suggestedAction: 'Review the loan repayment schedule and record catch-up payments.',
      actionRoute: `/loans/${worstOverdue.loanId}/analysis`,
    });
  }

  // 3. Debt reduction from actual recorded repayments in past 30 days
  const thirtyDaysAgo = new Date(referenceDate);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentPaid = round2(
    repayments
      .filter((rep) => new Date(rep.paymentDate) >= thirtyDaysAgo)
      .reduce((sum, rep) => sum + (Number(rep.amount) || 0), 0)
  );

  if (recentPaid > 0) {
    insights.push({
      title: 'Outstanding Debt Decreased This Month',
      description: `You recorded ${recentPaid} in repayments over the last 30 days, directly reducing your remaining debt obligation.`,
      priority: 'Low',
      relevantLoan: null,
      suggestedAction: 'Keep logging repayments consistently to stay ahead of schedule.',
      actionRoute: '/repayments',
    });
  }

  // 4. Upcoming repayment obligations in next 30 days
  const thirtyDaysOut = new Date(referenceDate);
  thirtyDaysOut.setDate(thirtyDaysOut.getDate() + 30);
  const todayStart = new Date(referenceDate);
  todayStart.setHours(0, 0, 0, 0);

  let upcomingCount = 0;
  let upcomingTotal = 0;
  activeLoans.forEach((item) => {
    item.schedule.forEach((row) => {
      const due = new Date(row.dueDate);
      if (row.remainingAmount > 0.01 && due >= todayStart && due <= thirtyDaysOut) {
        upcomingCount += 1;
        upcomingTotal += row.remainingAmount;
      }
    });
  });

  if (upcomingCount > 0) {
    insights.push({
      title: 'Upcoming Repayment Obligations',
      description: `You have ${upcomingCount} scheduled installment(s) due within the next 30 days totaling ${round2(upcomingTotal)}.`,
      priority: 'Medium',
      relevantLoan: null,
      suggestedAction: 'Check the Repayments schedule and reserve cash ahead of due dates.',
      actionRoute: '/repayments',
    });
  }

  // 5. Completed loan milestone
  if (completedLoans.length > 0) {
    const latestCompleted = completedLoans[0];
    insights.push({
      title: 'Loan Successfully Completed',
      description: `You have completed repayment for ${completedLoans.length} loan(s), including ${latestCompleted.loan.lenderName}.`,
      priority: 'Low',
      relevantLoan: {
        id: latestCompleted.loanId,
        lenderName: latestCompleted.loan.lenderName,
      },
      suggestedAction:
        'Redirect the freed monthly installment toward any remaining active loans in the Debt-Free Planner.',
      actionRoute: '/debt-planner',
    });
  }

  if (insights.length === 0) {
    insights.push({
      title: 'Active Loans Tracked Normally',
      description:
        'Your active loans show no overdue installments. Continue recording repayments on time to keep your portfolio healthy.',
      priority: 'Low',
      relevantLoan: null,
      suggestedAction: 'Log your next payment in Repayments when paid.',
      actionRoute: '/repayments',
    });
  }

  return insights;
};

module.exports = {
  RANGE_LABELS,
  resolveDateRangeCutoff,
  buildAnalyticsOverview,
  buildBorrowingTrends,
  buildRepaymentTrends,
  buildLoanComparison,
  buildFinancialForecast,
  buildAnalyticsInsights,
};
