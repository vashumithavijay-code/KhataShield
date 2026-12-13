import { describe, expect, test } from 'vitest';
import { buildDashboardAnalytics } from '../utils/dashboardInsights';

describe('Dashboard Analytics Derivation', () => {
  test('computes outstanding balance, health score, alerts, and insights from real loan records', () => {
    const summary = {
      totalBorrowed: 30000,
      totalAdditionalCharges: 1500,
      averageRiskScore: 50,
    };

    const loans = [
      {
        _id: 'loan1',
        lenderName: 'Shop Financier',
        loanDate: '2026-11-01T00:00:00.000Z',
        repaymentFrequency: 'daily',
        repaymentStatus: 'active',
        repaymentAmount: 300,
        loanDurationValue: 90,
        loanDurationUnit: 'days',
        termsClarity: 'verbal_only',
        calculation: {
          principalAmount: 20000,
          totalRepayment: 24000,
          allInEffectiveAnnualRate: 85,
          calculatedInstallmentAmount: 266.67,
          repaymentBreakdown: { monthly: 8000 },
        },
        riskAssessment: {
          riskScore: 76,
          riskCategory: 'Critical',
          warnings: ['Daily collection schedule increases missed-payment penalty risk.'],
        },
      },
      {
        _id: 'loan2',
        lenderName: 'Cooperative Bank',
        loanDate: '2026-10-01T00:00:00.000Z',
        repaymentFrequency: 'monthly',
        repaymentStatus: 'completed',
        repaymentAmount: 0,
        loanDurationValue: 12,
        loanDurationUnit: 'months',
        termsClarity: 'clear',
        calculation: {
          principalAmount: 10000,
          totalRepayment: 11000,
          allInEffectiveAnnualRate: 12,
          calculatedInstallmentAmount: 916.67,
          repaymentBreakdown: { monthly: 916.67 },
        },
        riskAssessment: {
          riskScore: 24,
          riskCategory: 'Low',
          warnings: [],
        },
      },
    ];

    const result = buildDashboardAnalytics(summary, loans);

    // Completed loan2 (11000) is excluded from outstanding balance
    expect(result.outstandingBalance).toBe(24000);
    expect(result.financialHealthScore).toBe(50);
    expect(result.highRiskAlerts).toHaveLength(1);
    expect(result.highRiskAlerts[0].lenderName).toBe('Shop Financier');
    expect(result.upcomingRepayments).toHaveLength(1);
    expect(result.monthlyRepaymentSeries).toHaveLength(1);
    expect(result.repaymentTrends).toHaveLength(2);
    expect(result.insights.length).toBeGreaterThanOrEqual(2);
  });
});
