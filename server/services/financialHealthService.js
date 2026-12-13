const { round2 } = require('./loanCalculatorService');
const { assessLoanRisk } = require('./riskAssessmentService');
const { buildRepaymentScheduleAndSummary } = require('./repaymentService');

const HEALTH_DISCLAIMER =
  'This Financial Health Score is an educational awareness indicator based on your recorded loans, repayments, and self-reported monthly income. It is not a credit bureau score or formal lending assessment.';

const getHealthCategory = (score) => {
  if (score >= 80) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 45) return 'Fair';
  if (score >= 25) return 'Poor';
  return 'Critical';
};

const getDtiBurdenCategory = (dtiRatio) => {
  if (dtiRatio === 0) return 'Debt-Free';
  if (dtiRatio <= 20) return 'Low Burden';
  if (dtiRatio <= 35) return 'Manageable';
  if (dtiRatio <= 50) return 'Elevated Burden';
  return 'Severe Burden';
};

/**
 * Computes Debt Overview, Debt-to-Income Analysis, Explainable Financial Health Score,
 * and Smart Recommendations strictly from actual MongoDB user, loan, and repayment data.
 */
const evaluateFinancialHealth = (user, loans = [], repayments = [], referenceDate = new Date()) => {
  const repaymentsByLoan = new Map();
  repayments.forEach((rep) => {
    const key = rep.loan?.toString ? rep.loan.toString() : String(rep.loan);
    const list = repaymentsByLoan.get(key) || [];
    list.push(rep);
    repaymentsByLoan.set(key, list);
  });

  let totalOriginalBorrowed = 0;
  let totalOutstandingDebt = 0;
  let totalRepaymentAmount = 0;
  let totalInterestBurden = 0;
  let totalAdditionalCharges = 0;
  let totalPaid = 0;
  let monthlyRepaymentObligations = 0;
  let activeLoansCount = 0;
  let completedLoansCount = 0;
  let overdueLoansCount = 0;
  let overdueInstallmentsCount = 0;

  let activeRiskScoreSum = 0;
  let activeRiskCount = 0;

  const loanWiseBurden = [];
  const activeOutstandingLoans = [];

  loans.forEach((loanDoc) => {
    const loan = loanDoc.toObject ? loanDoc.toObject() : loanDoc;
    const loanId = loan._id.toString();
    const loanReps = repaymentsByLoan.get(loanId) || [];

    const { calculation, repaymentSummary, scheduleSummary } =
      buildRepaymentScheduleAndSummary(loan, loanReps, referenceDate);
    const riskAssessment = assessLoanRisk(loan, calculation);

    const isCompleted =
      loan.repaymentStatus === 'completed' || repaymentSummary.remainingBalance <= 0.01;

    totalOriginalBorrowed += calculation.principalAmount;
    totalRepaymentAmount += calculation.totalRepayment;
    totalInterestBurden += calculation.totalInterest;
    totalAdditionalCharges += calculation.additionalCharges;
    totalPaid += repaymentSummary.totalPaid;

    if (isCompleted) {
      completedLoansCount += 1;
    } else {
      if (loan.repaymentStatus === 'overdue' || loan.repaymentStatus === 'defaulted') {
        overdueLoansCount += 1;
      } else {
        activeLoansCount += 1;
      }

      totalOutstandingDebt += repaymentSummary.remainingBalance;
      overdueInstallmentsCount += scheduleSummary.overdueCount;

      // Avoid double counting: add normalized monthly obligation once per active/overdue loan
      const monthlyObligation = Math.min(
        repaymentSummary.remainingBalance,
        calculation.repaymentBreakdown.monthly || 0
      );
      monthlyRepaymentObligations += monthlyObligation;

      activeRiskScoreSum += riskAssessment.riskScore;
      activeRiskCount += 1;

      activeOutstandingLoans.push({
        id: loanId,
        lenderName: loan.lenderName,
        principalAmount: calculation.principalAmount,
        totalRepaymentDue: repaymentSummary.totalRepaymentDue,
        totalPaid: repaymentSummary.totalPaid,
        outstandingBalance: repaymentSummary.remainingBalance,
        effectiveAnnualRate: calculation.allInEffectiveAnnualRate,
        nominalAnnualRate: calculation.nominalAnnualRate,
        minimumMonthlyPayment: Math.max(1, round2(monthlyObligation)),
        repaymentFrequency: loan.repaymentFrequency,
        repaymentStatus: loan.repaymentStatus,
        riskCategory: riskAssessment.riskCategory,
        riskScore: riskAssessment.riskScore,
        overdueCount: scheduleSummary.overdueCount,
      });
    }

    loanWiseBurden.push({
      id: loanId,
      lenderName: loan.lenderName,
      principalAmount: calculation.principalAmount,
      totalInterest: calculation.totalInterest,
      additionalCharges: calculation.additionalCharges,
      totalRepaymentDue: repaymentSummary.totalRepaymentDue,
      totalPaid: repaymentSummary.totalPaid,
      remainingBalance: isCompleted ? 0 : repaymentSummary.remainingBalance,
      progressPercentage: isCompleted ? 100 : repaymentSummary.progressPercentage,
      effectiveAnnualRate: calculation.allInEffectiveAnnualRate,
      monthlyObligation: isCompleted ? 0 : round2(calculation.repaymentBreakdown.monthly || 0),
      riskCategory: riskAssessment.riskCategory,
      repaymentStatus: isCompleted ? 'completed' : loan.repaymentStatus,
    });
  });

  const debtOverview = {
    totalLoans: loans.length,
    totalOriginalBorrowed: round2(totalOriginalBorrowed),
    totalOutstandingDebt: round2(totalOutstandingDebt),
    totalRepaymentAmount: round2(totalRepaymentAmount),
    totalInterestBurden: round2(totalInterestBurden),
    totalAdditionalCharges: round2(totalAdditionalCharges),
    totalPaid: round2(totalPaid),
    monthlyRepaymentObligations: round2(monthlyRepaymentObligations),
    activeLoansCount,
    completedLoansCount,
    overdueLoansCount,
    overdueInstallmentsCount,
    overallProgressPercentage:
      totalRepaymentAmount > 0
        ? round2(Math.min(100, (totalPaid / totalRepaymentAmount) * 100))
        : 0,
    loanWiseBurden,
  };

  // Debt-to-Income Analysis
  const rawIncome = user?.monthlyIncome;
  const isIncomeProvided =
    rawIncome !== null &&
    rawIncome !== undefined &&
    Number.isFinite(Number(rawIncome)) &&
    Number(rawIncome) > 0;

  let dtiAnalysis;
  if (!isIncomeProvided) {
    dtiAnalysis = {
      isIncomeProvided: false,
      monthlyIncome: null,
      monthlyRepaymentObligations: debtOverview.monthlyRepaymentObligations,
      remainingIncomeAfterRepayments: null,
      dtiRatio: null,
      burdenCategory: 'Incomplete Profile',
      explanation:
        'Add your monthly gross income to calculate your Debt-to-Income (DTI) ratio and unlock your Financial Health Score.',
    };
  } else {
    const monthlyIncome = round2(Number(rawIncome));
    const dtiRatio = round2((debtOverview.monthlyRepaymentObligations / monthlyIncome) * 100);
    const remainingIncome = round2(monthlyIncome - debtOverview.monthlyRepaymentObligations);
    const burdenCategory = getDtiBurdenCategory(dtiRatio);

    let explanation = `Your scheduled monthly debt obligations consume ${dtiRatio}% of your monthly gross income.`;
    if (remainingIncome < 0) {
      explanation = `Warning: Your scheduled monthly repayments exceed your monthly income by ${round2(Math.abs(remainingIncome))}.`;
    } else if (dtiRatio === 0) {
      explanation = 'You currently have no active monthly loan repayment obligations.';
    }

    dtiAnalysis = {
      isIncomeProvided: true,
      monthlyIncome,
      monthlyRepaymentObligations: debtOverview.monthlyRepaymentObligations,
      remainingIncomeAfterRepayments: remainingIncome,
      dtiRatio,
      burdenCategory,
      explanation,
    };
  }

  // Financial Health Score (0 - 100) — only computed when monthly income is provided
  let healthScore;
  if (!isIncomeProvided) {
    healthScore = {
      status: 'incomplete_profile',
      score: null,
      category: 'Incomplete Profile',
      factors: [],
      positiveDrivers: [],
      negativeDrivers: ['Monthly gross income is not provided yet.'],
      improvementSuggestions: [
        'Enter your monthly gross income in the Financial Profile section to generate your Financial Health Score.',
      ],
      disclaimer: HEALTH_DISCLAIMER,
    };
  } else {
    const dti = dtiAnalysis.dtiRatio;
    let dtiPoints = 0;
    if (dti === 0) dtiPoints = 40;
    else if (dti <= 15) dtiPoints = 36;
    else if (dti <= 25) dtiPoints = 30;
    else if (dti <= 35) dtiPoints = 22;
    else if (dti <= 50) dtiPoints = 12;
    else if (dti <= 75) dtiPoints = 5;
    else dtiPoints = 0;

    // Repayment Consistency & Overdue Control (max 25 pts)
    const overdueDeduction = Math.min(20, overdueInstallmentsCount * 5) + Math.min(10, overdueLoansCount * 5);
    const consistencyPoints = Math.max(0, 25 - overdueDeduction);

    // Loan Risk & Interest Quality (max 20 pts)
    const avgActiveRiskScore =
      activeRiskCount > 0 ? round2(activeRiskScoreSum / activeRiskCount) : 0;
    const riskQualityPoints =
      activeRiskCount === 0
        ? 20
        : Math.max(0, Math.round(20 * (1 - avgActiveRiskScore / 100)));

    // Repayment Progress & Paydown (max 15 pts)
    let progressPoints = 15;
    if (debtOverview.totalOutstandingDebt > 0) {
      const pct = debtOverview.overallProgressPercentage;
      if (pct >= 75) progressPoints = 15;
      else if (pct >= 50) progressPoints = 12;
      else if (pct >= 25) progressPoints = 9;
      else if (pct > 0) progressPoints = 6;
      else progressPoints = 3;
    }

    const totalScore = Math.max(
      0,
      Math.min(100, dtiPoints + consistencyPoints + riskQualityPoints + progressPoints)
    );
    const category = getHealthCategory(totalScore);

    const factors = [
      {
        factor: 'Debt-to-Income Ratio',
        points: dtiPoints,
        maxPoints: 40,
        impact: dti <= 25 ? 'positive' : dti <= 40 ? 'neutral' : 'negative',
        explanation: `Monthly repayments use ${dti}% of your monthly gross income.`,
      },
      {
        factor: 'Repayment Consistency',
        points: consistencyPoints,
        maxPoints: 25,
        impact: overdueInstallmentsCount === 0 ? 'positive' : 'negative',
        explanation:
          overdueInstallmentsCount === 0
            ? 'No overdue scheduled installments detected.'
            : `${overdueInstallmentsCount} overdue installment(s) reduced your score.`,
      },
      {
        factor: 'Interest & Risk Quality',
        points: riskQualityPoints,
        maxPoints: 20,
        impact: avgActiveRiskScore < 35 ? 'positive' : avgActiveRiskScore < 60 ? 'neutral' : 'negative',
        explanation:
          activeRiskCount === 0
            ? 'No active high-interest debt.'
            : `Average active loan risk score is ${avgActiveRiskScore}/100.`,
      },
      {
        factor: 'Debt Paydown Progress',
        points: progressPoints,
        maxPoints: 15,
        impact: debtOverview.overallProgressPercentage >= 50 || debtOverview.totalOutstandingDebt === 0 ? 'positive' : 'neutral',
        explanation:
          debtOverview.totalOutstandingDebt === 0
            ? 'All recorded loans are repaid.'
            : `${debtOverview.overallProgressPercentage}% of total repayment obligations paid so far.`,
      },
    ];

    const positiveDrivers = [];
    const negativeDrivers = [];
    const improvementSuggestions = [];

    if (dti <= 25) {
      positiveDrivers.push(`Healthy Debt-to-Income ratio (${dti}%).`);
    } else {
      negativeDrivers.push(`High Debt-to-Income ratio (${dti}% of monthly income).`);
      improvementSuggestions.push(
        'Avoid taking new credit until monthly repayments drop below 30% of income.'
      );
    }

    if (overdueInstallmentsCount === 0) {
      positiveDrivers.push('Zero overdue scheduled installments.');
    } else {
      negativeDrivers.push(`${overdueInstallmentsCount} overdue installment(s) hurting score.`);
      improvementSuggestions.push(
        'Clear overdue installments first to stop penalty buildup and improve repayment consistency.'
      );
    }

    if (repayments.length > 0 && debtOverview.totalPaid > 0) {
      positiveDrivers.push(
        `${repayments.length} repayment(s) logged totaling ${round2(debtOverview.totalPaid)}.`
      );
    }

    if (activeRiskCount > 0 && avgActiveRiskScore >= 50) {
      negativeDrivers.push(`Elevated average loan risk score (${avgActiveRiskScore}/100).`);
      improvementSuggestions.push(
        'Use the Debt-Free Planner (Avalanche strategy) to pay down your highest-EAR loan first.'
      );
    }

    if (improvementSuggestions.length === 0) {
      improvementSuggestions.push(
        'Maintain your consistent repayment schedule and keep building an emergency cash reserve.'
      );
    }

    healthScore = {
      status: 'calculated',
      score: totalScore,
      category,
      factors,
      positiveDrivers,
      negativeDrivers,
      improvementSuggestions,
      disclaimer: HEALTH_DISCLAIMER,
    };
  }

  // Smart Financial Recommendations
  const recommendations = generateSmartRecommendations({
    dtiAnalysis,
    debtOverview,
    activeOutstandingLoans,
    repayments,
    referenceDate,
  });

  return {
    debtOverview,
    dtiAnalysis,
    healthScore,
    recommendations,
    activeOutstandingLoans,
  };
};

/**
 * Generates grounded, data-backed recommendations without unsupported claims.
 */
const generateSmartRecommendations = ({
  dtiAnalysis,
  debtOverview,
  activeOutstandingLoans,
  repayments,
  referenceDate,
}) => {
  const recommendations = [];

  if (!dtiAnalysis.isIncomeProvided) {
    recommendations.push({
      title: 'Complete Your Financial Profile',
      explanation:
        'Your financial profile is incomplete because monthly income is missing. Adding monthly income unlocks accurate Debt-to-Income analysis and your Financial Health Score.',
      priority: 'high',
      action: 'Enter your monthly gross income in the Financial Profile form.',
      actionRoute: '/financial-health',
    });
  } else if (dtiAnalysis.dtiRatio > 35) {
    recommendations.push({
      title: 'High Monthly Debt Burden',
      explanation: `Your scheduled monthly repayments consume ${dtiAnalysis.dtiRatio}% of your monthly income, leaving limited room for living expenses and emergencies.`,
      priority: 'high',
      action: 'Use the Debt-Free Planner to prioritize closing your costliest or smallest loan early.',
      actionRoute: '/debt-planner',
    });
  }

  if (debtOverview.overdueInstallmentsCount > 0) {
    recommendations.push({
      title: 'Overdue Installments Detected',
      explanation: `You currently have ${debtOverview.overdueInstallmentsCount} overdue scheduled installment(s), which increases penalty exposure and lowers your Financial Health Score.`,
      priority: 'high',
      action: 'Review overdue schedules and log catch-up payments in Repayments.',
      actionRoute: '/repayments',
    });
  }

  if (activeOutstandingLoans.length > 0) {
    const sortedByEar = [...activeOutstandingLoans].sort(
      (a, b) => b.effectiveAnnualRate - a.effectiveAnnualRate
    );
    const highestEarLoan = sortedByEar[0];

    if (highestEarLoan.effectiveAnnualRate >= 36) {
      recommendations.push({
        title: 'High Effective Interest Rate Alert',
        explanation: `${highestEarLoan.lenderName} has an all-in effective annual rate of ${highestEarLoan.effectiveAnnualRate}%, making it expensive to carry.`,
        priority: 'high',
        action: `Consider prioritizing ${highestEarLoan.lenderName} for early payoff or refinancing into lower-cost formal credit.`,
        actionRoute: `/loans/${highestEarLoan.id}/analysis`,
      });
    }

    if (activeOutstandingLoans.length >= 2) {
      recommendations.push({
        title: 'Compare Avalanche vs. Snowball Payoff',
        explanation: `You have ${activeOutstandingLoans.length} active loans. Focusing extra payments on ${highestEarLoan.lenderName} (${highestEarLoan.effectiveAnnualRate}% EAR) reduces high-rate risk fastest.`,
        priority: 'medium',
        action: 'Simulate extra monthly payments in the Debt-Free Planner.',
        actionRoute: '/debt-planner',
      });
    }
  }

  // Only claim recent balance reduction when actual repayments occurred in the last 30 days
  const thirtyDaysAgo = new Date(referenceDate);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentPaid = round2(
    repayments
      .filter((rep) => new Date(rep.paymentDate) >= thirtyDaysAgo)
      .reduce((sum, rep) => sum + (Number(rep.amount) || 0), 0)
  );

  if (recentPaid > 0) {
    recommendations.push({
      title: 'Recent Repayment Progress Recorded',
      explanation: `Your recorded repayments of ${recentPaid} over the past 30 days have directly reduced your outstanding debt balance.`,
      priority: 'low',
      action: 'Continue logging every installment to maintain an accurate ledger.',
      actionRoute: '/repayments',
    });
  }

  if (recommendations.length === 0 && debtOverview.totalLoans > 0) {
    recommendations.push({
      title: 'Portfolio Within Manageable Bounds',
      explanation:
        'Your recorded loans show no overdue installments and manageable monthly repayment obligations relative to your income.',
      priority: 'low',
      action: 'Continue tracking payments on schedule in Repayments.',
      actionRoute: '/repayments',
    });
  }

  return recommendations;
};

module.exports = {
  evaluateFinancialHealth,
  getHealthCategory,
  getDtiBurdenCategory,
  HEALTH_DISCLAIMER,
};
