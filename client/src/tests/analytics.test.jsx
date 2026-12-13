import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { AnalyticsPage } from '../pages/AnalyticsPage';

const mockOverview = vi.fn();
const mockComparison = vi.fn();
const mockForecast = vi.fn();
const mockInsights = vi.fn();

vi.mock('../services/analyticsService', () => ({
  getAnalyticsOverview: (range) => mockOverview(range),
  getLoanComparison: (range) => mockComparison(range),
  getFinancialForecast: (budget) => mockForecast(budget),
  getAnalyticsInsights: () => mockInsights(),
}));

vi.mock('../services/notificationService', () => ({
  getUnreadCount: vi.fn().mockResolvedValue({ data: { unreadCount: 0 } }),
  getNotifications: vi.fn().mockResolvedValue({ data: { notifications: [], unreadCount: 0 } }),
  markNotificationAsRead: vi.fn().mockResolvedValue({ success: true }),
  markAllNotificationsAsRead: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { name: 'Tester', email: 'tester@example.com' },
    logout: vi.fn(),
  }),
}));

vi.mock('../hooks/useToast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('../components/charts/AnalyticsCharts', () => ({
  AnalyticsCharts: ({ charts }) => (
    <div data-testid="analytics-charts">
      <span>Borrowing points: {charts?.borrowingTrends?.length || 0}</span>
      <span>Progress items: {charts?.repaymentProgressList?.length || 0}</span>
    </div>
  ),
}));

const sampleOverviewPayload = {
  range: 'all',
  rangeLabel: 'All Time',
  summary: {
    totalLoans: 2,
    totalBorrowedAmount: 30000,
    totalOutstandingDebt: 18000,
    totalAmountRepaid: 14000,
    totalInterestBurden: 3600,
    totalAdditionalCharges: 400,
    monthlyRepaymentObligations: 3200,
    activeLoansCount: 1,
    completedLoansCount: 1,
    overdueLoansCount: 0,
  },
  charts: {
    borrowingTrends: [{ monthKey: '2026-12', label: 'Dec 26', principalBorrowed: 30000, totalRepaymentDue: 34000 }],
    repaymentTrends: [{ monthKey: '2026-12', label: 'Dec 26', amountPaid: 14000 }],
    outstandingDistribution: [{ id: 'l1', lenderName: 'Market Credit', outstandingBalance: 18000 }],
    interestBurdenByLoan: [{ id: 'l1', lenderName: 'Market Credit', totalInterest: 3600, additionalCharges: 400 }],
    principalVsInterest: [{ id: 'l1', lenderName: 'Market Credit', principalAmount: 20000, totalInterest: 3600, additionalCharges: 400 }],
    repaymentProgressList: [{ id: 'l1', lenderName: 'Market Credit', totalPaid: 4000, totalRepaymentDue: 22000, progressPercentage: 18.18 }],
  },
};

describe('AnalyticsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  test('renders summary cards, chart data, intelligence, forecast, and updates when date-range changes', async () => {
    mockOverview.mockResolvedValue({ data: sampleOverviewPayload });
    mockComparison.mockResolvedValue({
      data: {
        loans: [
          {
            id: 'l1',
            lenderName: 'Market Credit',
            durationLabel: '6 months',
            repaymentFrequency: 'monthly',
            repaymentStatus: 'active',
            principalAmount: 20000,
            effectiveAnnualRate: 48,
            totalRepayment: 22000,
            amountPaid: 4000,
            outstandingBalance: 18000,
            totalInterestBurden: 2000,
            repaymentProgress: 18.18,
            overdueInstallmentsCount: 0,
            isOverdue: false,
            riskCategory: 'High',
          },
        ],
        highlights: {
          highestInterestLoan: { lenderName: 'Market Credit', effectiveAnnualRate: 48 },
          highestOutstandingLoan: { lenderName: 'Market Credit', outstandingBalance: 18000 },
          overdueLoans: [],
          nearingCompletionLoans: [],
        },
        comparisonNote: 'Compare via All-In EAR.',
      },
    });
    mockForecast.mockResolvedValue({
      data: {
        currentState: { activeLoansCount: 1, upcoming30DayTotal: 3200, upcomingObligations: [] },
        currentBehaviorForecast: { monthsToDebtFree: 6, monthlyPayment: 3200, projectedDebtFreeDate: '2027-06-01T00:00:00Z' },
        additionalPaymentForecast: { extraMonthlyBudget: 1000, monthsToDebtFree: 5, monthsSaved: 1, monthlyPayment: 4200, projectedDebtFreeDate: '2027-05-01T00:00:00Z' },
        progressForecast: [{ month: 1, horizonLabel: '+1 Month', currentBehaviorProgress: 25, extraPaymentProgress: 35 }],
        assumptions: ['Read-only forecast estimate.'],
      },
    });
    mockInsights.mockResolvedValue({
      data: {
        insights: [
          {
            title: 'High Interest Cost Driver Identified',
            description: 'Market Credit carries 48% EAR.',
            priority: 'High',
            relevantLoan: { id: 'l1', lenderName: 'Market Credit' },
            suggestedAction: 'Prioritize payoff.',
            actionRoute: '/loans/l1/analysis',
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      const borrowedCard = screen.getByRole('region', { name: /Total Borrowed Amount/i });
      expect(within(borrowedCard).getByText(/30,000/)).toBeTruthy();
    });

    expect(screen.getByTestId('analytics-charts').textContent).toContain('Borrowing points: 1');
    expect(screen.getByText(/High Interest Cost Driver Identified/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Last 30 Days/i }));

    await waitFor(() => {
      expect(mockOverview).toHaveBeenCalledWith('30d');
      expect(mockComparison).toHaveBeenCalledWith('30d');
      expect(screen.queryByText(/Analyzing loans, repayments, and forecasts/i)).toBeNull();
    });
  });

  test('renders error banner when analytics API fails', async () => {
    mockOverview.mockRejectedValueOnce(new Error('Network Error'));
    mockComparison.mockResolvedValueOnce({ data: { loans: [] } });
    mockForecast.mockResolvedValueOnce({ data: null });
    mockInsights.mockResolvedValueOnce({ data: { insights: [] } });

    render(
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
  });

  test('renders empty state when user has no loans', async () => {
    mockOverview.mockResolvedValueOnce({
      data: {
        range: 'all',
        rangeLabel: 'All Time',
        summary: { totalLoans: 0 },
        charts: {},
      },
    });
    mockComparison.mockResolvedValueOnce({ data: { loans: [], highlights: {} } });
    mockForecast.mockResolvedValueOnce({ data: { currentState: { activeLoansCount: 0 } } });
    mockInsights.mockResolvedValueOnce({ data: { insights: [] } });

    render(
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/No Loan Data to Analyze Yet/i)).toBeTruthy();
    });
  });
});
