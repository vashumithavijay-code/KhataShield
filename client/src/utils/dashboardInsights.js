/**
 * Derives real dashboard metrics, chart series, upcoming repayment estimates,
 * high-risk alerts, and insights strictly from authenticated MongoDB loan records.
 */

const addFrequencyStep = (date, frequency) => {
  const next = new Date(date);
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    default:
      break;
  }
  return next;
};

const computeEndDate = (startDate, durationValue, durationUnit) => {
  const end = new Date(startDate);
  const val = Number(durationValue) || 1;
  switch (durationUnit) {
    case 'days':
      end.setDate(end.getDate() + val);
      break;
    case 'weeks':
      end.setDate(end.getDate() + val * 7);
      break;
    case 'months':
      end.setMonth(end.getMonth() + val);
      break;
    case 'years':
      end.setFullYear(end.getFullYear() + val);
      break;
    default:
      end.setMonth(end.getMonth() + val);
  }
  return end;
};

export const buildDashboardAnalytics = (summary, loans = []) => {
  const safeSummary = summary || {};

  // 1. Outstanding Loan Balance (prefer backend-computed totalDue - totalPaid across all loans)
  const outstandingBalance =
    safeSummary.outstandingBalance !== undefined
      ? Number(safeSummary.outstandingBalance) || 0
      : loans.reduce((sum, loan) => {
          if (loan.repaymentSummary?.remainingBalance !== undefined) {
            return sum + loan.repaymentSummary.remainingBalance;
          }
          if (loan.repaymentStatus === 'completed') return sum;
          return sum + (loan.calculation?.totalRepayment || 0);
        }, 0);

  // 2. Financial Health Score (inverse of average portfolio risk score)
  const avgRisk = Number(safeSummary.averageRiskScore) || 0;
  const financialHealthScore =
    loans.length > 0 ? Math.max(0, Math.min(100, Math.round(100 - avgRisk))) : null;

  let healthLabel = 'No Data';
  let healthTone = 'teal';
  if (financialHealthScore !== null) {
    if (financialHealthScore >= 75) {
      healthLabel = 'Healthy';
      healthTone = 'emerald';
    } else if (financialHealthScore >= 50) {
      healthLabel = 'Moderate Strain';
      healthTone = 'amber';
    } else if (financialHealthScore >= 25) {
      healthLabel = 'High Burden';
      healthTone = 'amber';
    } else {
      healthLabel = 'Critical Risk';
      healthTone = 'red';
    }
  }

  // 3. Loan Repayment Trends (chronological by loanDate)
  const chronological = [...loans].sort(
    (a, b) => new Date(a.loanDate) - new Date(b.loanDate)
  );
  const trendMap = new Map();
  chronological.forEach((loan) => {
    const dt = new Date(loan.loanDate);
    const label = Number.isNaN(dt.getTime())
      ? 'Unknown'
      : dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    const entry = trendMap.get(label) || { label, principal: 0, repayment: 0 };
    entry.principal += loan.calculation?.principalAmount || 0;
    entry.repayment += loan.calculation?.totalRepayment || 0;
    trendMap.set(label, entry);
  });
  const repaymentTrends = Array.from(trendMap.values());

  // 4. Borrowed vs Outstanding per loan (latest 6 loans)
  const borrowedVsOutstanding = [...loans].slice(0, 6).map((loan) => ({
    id: loan._id,
    lenderName: loan.lenderName,
    borrowed: loan.calculation?.principalAmount || 0,
    outstanding:
      loan.repaymentSummary?.remainingBalance !== undefined
        ? loan.repaymentSummary.remainingBalance
        : loan.repaymentStatus === 'completed'
        ? 0
        : loan.calculation?.totalRepayment || 0,
  }));

  // 5. Monthly Repayment Analysis (monthly equivalent burden for active/overdue loans)
  const monthlyRepaymentSeries = loans
    .filter((loan) => loan.repaymentStatus !== 'completed')
    .slice(0, 6)
    .map((loan) => ({
      id: loan._id,
      lenderName: loan.lenderName,
      monthlyEquivalent: loan.calculation?.repaymentBreakdown?.monthly || 0,
    }));

  const totalMonthlyCommitment = loans
    .filter((loan) => loan.repaymentStatus !== 'completed')
    .reduce(
      (sum, loan) => sum + (loan.calculation?.repaymentBreakdown?.monthly || 0),
      0
    );

  // 6. High-Risk Loan Alerts
  const highRiskAlerts = loans
    .filter(
      (loan) =>
        loan.riskAssessment?.riskCategory === 'High' ||
        loan.riskAssessment?.riskCategory === 'Critical' ||
        loan.repaymentStatus === 'overdue' ||
        loan.repaymentStatus === 'defaulted'
    )
    .sort((a, b) => (b.riskAssessment?.riskScore || 0) - (a.riskAssessment?.riskScore || 0));

  // 7. Upcoming Repayments (estimated next due date from loanDate + frequency)
  const now = new Date();
  const upcomingRepayments = loans
    .filter((loan) => loan.repaymentStatus === 'active' || loan.repaymentStatus === 'overdue')
    .map((loan) => {
      const start = new Date(loan.loanDate);
      const end = computeEndDate(start, loan.loanDurationValue, loan.loanDurationUnit);
      let nextDue = new Date(start);

      if (loan.repaymentFrequency === 'lump_sum') {
        nextDue = end;
      } else {
        let guard = 0;
        while (nextDue < now && nextDue < end && guard < 1500) {
          nextDue = addFrequencyStep(nextDue, loan.repaymentFrequency);
          guard += 1;
        }
      }

      const amountDue =
        loan.repaymentAmount > 0
          ? loan.repaymentAmount
          : loan.calculation?.calculatedInstallmentAmount || 0;

      return {
        id: loan._id,
        lenderName: loan.lenderName,
        frequency: loan.repaymentFrequency,
        status: loan.repaymentStatus,
        nextDueDate: nextDue,
        amountDue,
        riskCategory: loan.riskAssessment?.riskCategory || 'Low',
      };
    })
    .sort((a, b) => a.nextDueDate - b.nextDueDate)
    .slice(0, 5);

  // 8. Data-Driven Financial Insights
  const insights = [];
  if (loans.length > 0) {
    const costliest = [...loans].sort(
      (a, b) =>
        (b.calculation?.allInEffectiveAnnualRate || 0) -
        (a.calculation?.allInEffectiveAnnualRate || 0)
    )[0];

    if (costliest) {
      insights.push({
        title: 'Highest Cost Loan',
        detail: `${costliest.lenderName} carries an all-in effective annual rate of ${costliest.calculation?.allInEffectiveAnnualRate}%.`,
        tone:
          (costliest.calculation?.allInEffectiveAnnualRate || 0) >= 36 ? 'warning' : 'info',
      });
    }

    const totalCharges = Number(safeSummary.totalAdditionalCharges) || 0;
    const totalBorrowed = Number(safeSummary.totalBorrowed) || 0;
    if (totalCharges > 0 && totalBorrowed > 0) {
      const feePct = ((totalCharges / totalBorrowed) * 100).toFixed(1);
      insights.push({
        title: 'Fee & Charge Impact',
        detail: `Additional charges add ${feePct}% on top of your total borrowed principal.`,
        tone: Number(feePct) >= 5 ? 'warning' : 'info',
      });
    }

    const undocumentedCount = loans.filter(
      (l) => l.termsClarity === 'verbal_only' || l.termsClarity === 'unclear'
    ).length;
    if (undocumentedCount > 0) {
      insights.push({
        title: 'Documentation Alert',
        detail: `${undocumentedCount} loan(s) have verbal-only or unclear terms. Keep written receipts for every payment.`,
        tone: 'warning',
      });
    } else {
      insights.push({
        title: 'Clear Terms Recorded',
        detail: 'All recorded loans currently have clear written terms documented.',
        tone: 'success',
      });
    }
  }

  return {
    outstandingBalance: Math.round(outstandingBalance * 100) / 100,
    financialHealthScore,
    healthLabel,
    healthTone,
    totalMonthlyCommitment: Math.round(totalMonthlyCommitment * 100) / 100,
    repaymentTrends,
    borrowedVsOutstanding,
    monthlyRepaymentSeries,
    highRiskAlerts,
    upcomingRepayments,
    insights,
  };
};
