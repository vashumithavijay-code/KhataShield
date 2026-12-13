import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FinancialHealthPage } from '../pages/FinancialHealthPage';
import { DebtPlannerPage } from '../pages/DebtPlannerPage';

const mockOverview = vi.fn();
const mockUpdateProfile = vi.fn();
const mockDebtPlan = vi.fn();

vi.mock('../services/financialHealthService', () => ({
  getFinancialHealthOverview: () => mockOverview(),
  updateFinancialProfile: (payload) => mockUpdateProfile(payload),
  generateDebtPlan: (payload) => mockDebtPlan(payload),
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
    refreshUser: vi.fn(),
  }),
}));

vi.mock('../hooks/useToast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

// Avoid Canvas context errors in jsdom for Chart.js components
vi.mock('../components/charts/FinancialHealthCharts', () => ({
  FinancialHealthCharts: () => <div data-testid="fh-charts" />,
}));
vi.mock('../components/charts/DebtPlannerCharts', () => ({
  DebtPlannerCharts: () => <div data-testid="dp-charts" />,
}));

describe('Financial Health & Debt Planner Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  test('displays incomplete-profile state when monthly income is missing and validates zero income', async () => {
    mockOverview.mockResolvedValueOnce({
      data: {
        profile: { monthlyIncome: null },
        healthScore: {
          status: 'incomplete_profile',
          score: null,
          category: 'Incomplete Profile',
          disclaimer: 'Educational indicator only.',
        },
        dtiAnalysis: {
          isIncomeProvided: false,
          monthlyIncome: null,
          monthlyRepaymentObligations: 2000,
          remainingIncomeAfterRepayments: null,
          dtiRatio: null,
          burdenCategory: 'Incomplete Profile',
          explanation: 'Add your monthly gross income.',
        },
        debtOverview: {
          totalLoans: 1,
          totalOriginalBorrowed: 20000,
          totalOutstandingDebt: 20000,
          totalInterestBurden: 2400,
          totalRepaymentAmount: 22400,
          monthlyRepaymentObligations: 2000,
          activeLoansCount: 1,
          completedLoansCount: 0,
          overdueInstallmentsCount: 0,
          overallProgressPercentage: 0,
          loanWiseBurden: [],
        },
        recommendations: [],
        debtFreePreview: { monthsToDebtFree: 10, projectedDebtFreeDate: '2027-10-01' },
      },
    });

    render(
      <MemoryRouter>
        <FinancialHealthPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Incomplete Financial Profile/i)).toBeTruthy();
    });

    const incomeInput = screen.getByLabelText(/Monthly Gross Income/i);
    fireEvent.change(incomeInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Financial Profile/i }));

    expect(screen.getByRole('alert').textContent).toMatch(/greater than 0/i);
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  test('renders Debt-Free Planner comparison and allows switching strategies', async () => {
    mockDebtPlan.mockResolvedValue({
      data: {
        activeLoans: [
          {
            id: 'l1',
            lenderName: 'Lender One',
            outstandingBalance: 12000,
            effectiveAnnualRate: 36,
            minimumMonthlyPayment: 1500,
          },
        ],
        selectedStrategy: 'avalanche',
        selectedPlan: {
          strategy: 'avalanche',
          extraMonthlyBudget: 1000,
          totalStartingDebt: 12000,
          totalMinimumMonthlyPayment: 1500,
          totalMonthlyPlannedPayment: 2500,
          monthsToDebtFree: 5,
          baselineMonths: 8,
          monthsSaved: 3,
          projectedDebtFreeDate: '2027-05-01T00:00:00.000Z',
          baselineDebtFreeDate: '2027-08-01T00:00:00.000Z',
          payoffOrder: [
            {
              priorityRank: 1,
              loanId: 'l1',
              lenderName: 'Lender One',
              startingBalance: 12000,
              effectiveAnnualRate: 36,
              minimumMonthlyPayment: 1500,
              payoffMonth: 5,
              projectedPayoffDate: '2027-05-01T00:00:00.000Z',
            },
          ],
          monthlyTimeline: [],
        },
        comparison: {
          avalanche: { monthsToDebtFree: 5, payoffOrder: [{ lenderName: 'Lender One', payoffMonth: 5 }] },
          snowball: { monthsToDebtFree: 5, payoffOrder: [{ lenderName: 'Lender One', payoffMonth: 5 }] },
        },
        assumptions: ['Simulation only.'],
      },
    });

    render(
      <MemoryRouter>
        <DebtPlannerPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      const estimateCard = screen.getByRole('region', {
        name: /Estimated Time to Debt-Free/i,
      });
      expect(within(estimateCard).getByText('5 Month(s)')).toBeTruthy();
    });

    // Strategy comparison cards also display payoff durations
    expect(screen.getAllByText(/5 month\(s\)/i).length).toBeGreaterThanOrEqual(3);

    fireEvent.change(screen.getByLabelText(/Repayment Strategy/i), {
      target: { value: 'snowball' },
    });

    await waitFor(() => {
      expect(mockDebtPlan).toHaveBeenCalledWith(
        expect.objectContaining({ strategy: 'snowball' })
      );
    });
  });
});
