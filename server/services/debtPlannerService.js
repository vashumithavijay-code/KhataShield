const { round2 } = require('./loanCalculatorService');

const MAX_SIMULATION_MONTHS = 360;

const addMonths = (date, months) => {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
};

const formatMonthLabel = (date) =>
  date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

/**
 * Runs a single non-mutating debt payoff simulation preserving minimum payments
 * across all active loans before allocating extra monthly budget + freed-up minimums.
 */
const runStrategySimulation = (activeLoans, extraMonthlyBudget, strategy, startDate = new Date()) => {
  if (!activeLoans || activeLoans.length === 0) {
    return {
      strategy,
      extraMonthlyBudget: round2(extraMonthlyBudget),
      totalStartingDebt: 0,
      totalMinimumMonthlyPayment: 0,
      totalMonthlyPlannedPayment: 0,
      monthsToDebtFree: 0,
      projectedDebtFreeDate: startDate,
      payoffOrder: [],
      monthlyTimeline: [],
      reachedMaxHorizon: false,
    };
  }

  const extraBudget = Math.max(0, Number(extraMonthlyBudget) || 0);

  // Clone loans so actual records are never mutated
  const state = activeLoans.map((loan) => ({
    id: loan.id,
    lenderName: loan.lenderName,
    startingBalance: round2(loan.outstandingBalance),
    remainingBalance: round2(loan.outstandingBalance),
    effectiveAnnualRate: Number(loan.effectiveAnnualRate) || 0,
    minimumMonthlyPayment: Math.max(
      1,
      Math.min(round2(loan.outstandingBalance), round2(loan.minimumMonthlyPayment || 1))
    ),
    payoffMonth: null,
    projectedPayoffDate: null,
  }));

  const sortPriority = (a, b) => {
    if (strategy === 'snowball') {
      if (a.remainingBalance !== b.remainingBalance) {
        return a.remainingBalance - b.remainingBalance;
      }
      return b.effectiveAnnualRate - a.effectiveAnnualRate;
    }
    // Default: avalanche (highest effective interest rate first)
    if (b.effectiveAnnualRate !== a.effectiveAnnualRate) {
      return b.effectiveAnnualRate - a.effectiveAnnualRate;
    }
    return a.remainingBalance - b.remainingBalance;
  };

  const totalStartingDebt = round2(
    state.reduce((sum, item) => sum + item.startingBalance, 0)
  );
  const totalMinimumMonthlyPayment = round2(
    state.reduce((sum, item) => sum + item.minimumMonthlyPayment, 0)
  );
  const totalMonthlyPlannedPayment = round2(totalMinimumMonthlyPayment + extraBudget);

  const monthlyTimeline = [
    {
      month: 0,
      label: 'Now',
      remainingDebt: totalStartingDebt,
      paidThisMonth: 0,
    },
  ];

  let month = 0;

  while (
    state.some((item) => item.remainingBalance > 0.01) &&
    month < MAX_SIMULATION_MONTHS
  ) {
    month += 1;
    const currentDate = addMonths(startDate, month);
    let paidThisMonth = 0;
    let availablePool = totalMonthlyPlannedPayment;

    // Step 1: Preserve minimum scheduled payments for all unpaid loans first
    state.forEach((loan) => {
      if (loan.remainingBalance <= 0.01) return;
      const minDue = Math.min(loan.remainingBalance, loan.minimumMonthlyPayment, availablePool);
      loan.remainingBalance = round2(Math.max(0, loan.remainingBalance - minDue));
      availablePool = round2(Math.max(0, availablePool - minDue));
      paidThisMonth = round2(paidThisMonth + minDue);

      if (loan.remainingBalance <= 0.01 && loan.payoffMonth === null) {
        loan.payoffMonth = month;
        loan.projectedPayoffDate = currentDate;
      }
    });

    // Step 2: Allocate remaining extra budget + freed minimums according to chosen strategy
    if (availablePool > 0.01) {
      const prioritized = state
        .filter((loan) => loan.remainingBalance > 0.01)
        .sort(sortPriority);

      for (const target of prioritized) {
        if (availablePool <= 0.01) break;
        const extraPayment = Math.min(target.remainingBalance, availablePool);
        target.remainingBalance = round2(Math.max(0, target.remainingBalance - extraPayment));
        availablePool = round2(Math.max(0, availablePool - extraPayment));
        paidThisMonth = round2(paidThisMonth + extraPayment);

        if (target.remainingBalance <= 0.01 && target.payoffMonth === null) {
          target.payoffMonth = month;
          target.projectedPayoffDate = currentDate;
        }
      }
    }

    const totalRemaining = round2(
      state.reduce((sum, item) => sum + item.remainingBalance, 0)
    );

    monthlyTimeline.push({
      month,
      label: formatMonthLabel(currentDate),
      remainingDebt: totalRemaining,
      paidThisMonth,
    });
  }

  const reachedMaxHorizon = state.some((item) => item.remainingBalance > 0.01);
  const projectedDebtFreeDate = addMonths(startDate, month);

  const payoffOrder = [...state]
    .sort((a, b) => {
      const mA = a.payoffMonth ?? MAX_SIMULATION_MONTHS + 1;
      const mB = b.payoffMonth ?? MAX_SIMULATION_MONTHS + 1;
      if (mA !== mB) return mA - mB;
      return sortPriority(a, b);
    })
    .map((item, idx) => ({
      priorityRank: idx + 1,
      loanId: item.id,
      lenderName: item.lenderName,
      startingBalance: item.startingBalance,
      effectiveAnnualRate: item.effectiveAnnualRate,
      minimumMonthlyPayment: item.minimumMonthlyPayment,
      payoffMonth: item.payoffMonth,
      projectedPayoffDate: item.projectedPayoffDate,
    }));

  return {
    strategy,
    extraMonthlyBudget: round2(extraBudget),
    totalStartingDebt,
    totalMinimumMonthlyPayment,
    totalMonthlyPlannedPayment,
    monthsToDebtFree: month,
    projectedDebtFreeDate,
    payoffOrder,
    monthlyTimeline,
    reachedMaxHorizon,
  };
};

/**
 * Simulates selected strategy alongside baseline (no extra budget) and strategy comparison.
 */
const simulateDebtFreePlan = (
  activeLoans = [],
  { extraMonthlyBudget = 0, strategy = 'avalanche', referenceDate = new Date() } = {}
) => {
  const baselinePlan = runStrategySimulation(activeLoans, 0, strategy, referenceDate);
  const avalanchePlan = runStrategySimulation(
    activeLoans,
    extraMonthlyBudget,
    'avalanche',
    referenceDate
  );
  const snowballPlan = runStrategySimulation(
    activeLoans,
    extraMonthlyBudget,
    'snowball',
    referenceDate
  );

  const selectedPlan = strategy === 'snowball' ? snowballPlan : avalanchePlan;
  const monthsSaved = Math.max(
    0,
    baselinePlan.monthsToDebtFree - selectedPlan.monthsToDebtFree
  );

  const assumptions = [
    'Projected plans use each active loan’s current remaining balance (total repayment due minus actual recorded payments) and do not modify actual MongoDB loan records.',
    'Minimum monthly repayments are preserved for every active loan before allocating any additional monthly budget.',
    'When a loan finishes early, its freed minimum monthly payment rolls over into the next prioritized loan.',
    'Debt Avalanche prioritizes the highest effective annual interest rate first; Debt Snowball prioritizes the smallest remaining balance first.',
    'Projected payoff timelines are planning estimates and remain distinct from your actual recorded repayment history.',
  ];

  return {
    selectedStrategy: strategy,
    selectedPlan: {
      ...selectedPlan,
      baselineMonths: baselinePlan.monthsToDebtFree,
      baselineDebtFreeDate: baselinePlan.projectedDebtFreeDate,
      monthsSaved,
    },
    comparison: {
      avalanche: avalanchePlan,
      snowball: snowballPlan,
    },
    assumptions,
  };
};

module.exports = {
  simulateDebtFreePlan,
  runStrategySimulation,
  MAX_SIMULATION_MONTHS,
};
