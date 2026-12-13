import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ReportsPage } from '../pages/ReportsPage';

const mockGetLoans = vi.fn();
const mockGetReportHistory = vi.fn();
const mockDownloadReportFile = vi.fn();
const mockDeleteReportHistoryItem = vi.fn();

vi.mock('../services/loanService', () => ({
  getLoans: (params) => mockGetLoans(params),
}));

vi.mock('../services/reportService', () => ({
  getReportHistory: () => mockGetReportHistory(),
  downloadReportFile: (opts) => mockDownloadReportFile(opts),
  deleteReportHistoryItem: (id) => mockDeleteReportHistoryItem(id),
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

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetLoans.mockResolvedValue({
      data: {
        loans: [
          {
            _id: 'loan-123',
            lenderName: 'Kirana Credit',
            loanDate: '2026-11-01T00:00:00.000Z',
          },
        ],
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  test('renders report options, empty report history, and triggers PDF and Excel downloads with loading states', async () => {
    mockGetReportHistory.mockResolvedValue({ data: { history: [] } });

    let resolveDownload;
    mockDownloadReportFile.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDownload = resolve;
        })
    );

    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Custom Report Generator/i)).toBeTruthy();
    });

    expect(screen.getByText(/No Reports Generated Yet/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Individual Loan Statement/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Complete Excel Workbook/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Individual Loan Statement/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Complete Excel Workbook/i })).toBeTruthy();

    // Select Individual Loan Statement in custom builder and submit
    fireEvent.change(screen.getByLabelText(/Report Type/i), {
      target: { value: 'loan_statement' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate & Download/i }));

    expect(screen.getByRole('button', { name: /Generating Report/i })).toBeTruthy();
    expect(mockDownloadReportFile).toHaveBeenCalledWith(
      expect.objectContaining({
        reportType: 'loan_statement',
        loanId: 'loan-123',
        format: 'PDF',
      })
    );

    resolveDownload({ fileName: 'khatashield-loan-statement.pdf' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Generate & Download/i })).toBeTruthy();
    });

    // Trigger Excel workbook download via quick card
    mockDownloadReportFile.mockResolvedValueOnce({
      fileName: 'khatashield-workbook.xlsx',
    });
    fireEvent.click(screen.getByRole('button', { name: /Download Excel/i }));

    await waitFor(() => {
      expect(mockDownloadReportFile).toHaveBeenCalledWith(
        expect.objectContaining({
          reportType: 'complete_excel',
          format: 'Excel',
        })
      );
    });
  });

  test('displays report history items and shows error banner if report generation fails', async () => {
    mockGetReportHistory.mockResolvedValue({
      data: {
        history: [
          {
            _id: 'hist-1',
            reportName: 'Complete Financial Report (All Time)',
            reportType: 'complete_financial',
            format: 'PDF',
            dateRange: 'all',
            generatedAt: new Date().toISOString(),
          },
        ],
      },
    });
    mockDownloadReportFile.mockRejectedValueOnce(new Error('PDF engine error'));

    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Complete Financial Report \(All Time\)/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Download$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/PDF engine error/i);
    });
  });
});
