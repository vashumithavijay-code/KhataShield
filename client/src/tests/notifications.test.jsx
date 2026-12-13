import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { NotificationBell } from '../components/NotificationBell';
import { NotificationsPage } from '../pages/NotificationsPage';

const mockGetNotifications = vi.fn();
const mockGetUnreadCount = vi.fn();
const mockMarkAsRead = vi.fn();
const mockMarkAllAsRead = vi.fn();
const mockDeleteNotification = vi.fn();
const mockClearRead = vi.fn();
const mockSync = vi.fn();
const mockGetPrefs = vi.fn();
const mockUpdatePrefs = vi.fn();

vi.mock('../services/notificationService', () => ({
  getNotifications: (params) => mockGetNotifications(params),
  getUnreadCount: () => mockGetUnreadCount(),
  markNotificationAsRead: (id) => mockMarkAsRead(id),
  markAllNotificationsAsRead: () => mockMarkAllAsRead(),
  deleteNotification: (id) => mockDeleteNotification(id),
  clearReadNotifications: () => mockClearRead(),
  syncNotifications: () => mockSync(),
  getNotificationPreferences: () => mockGetPrefs(),
  updateNotificationPreferences: (prefs) => mockUpdatePrefs(prefs),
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

describe('NotificationBell & NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUnreadCount.mockResolvedValue({ data: { unreadCount: 0 } });
  });

  afterEach(() => {
    cleanup();
  });

  test('NotificationBell shows unread badge, opens dropdown, and marks all read', async () => {
    mockGetUnreadCount.mockResolvedValue({ data: { unreadCount: 2 } });
    mockGetNotifications.mockResolvedValue({
      data: {
        unreadCount: 2,
        notifications: [
          {
            _id: 'n1',
            title: 'Repayment Due Today: Kirana Loan',
            description: 'Installment #2 due today.',
            category: 'repayment_reminder',
            priority: 'High',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
        ],
      },
    });
    mockMarkAllAsRead.mockResolvedValue({ data: { modifiedCount: 2 } });

    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('unread-badge').textContent).toBe('2');
    });

    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));

    await waitFor(() => {
      expect(screen.getByText(/Repayment Due Today: Kirana Loan/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));

    await waitFor(() => {
      expect(mockMarkAllAsRead).toHaveBeenCalledTimes(1);
    });
  });

  test('NotificationsPage displays loading, notifications, mark read, delete, and preferences', async () => {
    mockGetNotifications.mockResolvedValue({
      data: {
        unreadCount: 1,
        notifications: [
          {
            _id: 'n10',
            title: 'Overdue Installment: Bazaar Credit',
            description: 'Installment #1 missed due date.',
            category: 'overdue_alert',
            priority: 'High',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
        ],
      },
    });
    mockGetPrefs.mockResolvedValue({
      data: {
        preferences: {
          repaymentReminders: true,
          overdueAlerts: true,
          financialHealthAlerts: true,
          loanAlerts: true,
        },
      },
    });
    mockMarkAsRead.mockResolvedValue({ data: { notification: { _id: 'n10', isRead: true } } });
    mockDeleteNotification.mockResolvedValue({ success: true });
    mockUpdatePrefs.mockResolvedValue({
      data: {
        preferences: {
          repaymentReminders: false,
          overdueAlerts: true,
          financialHealthAlerts: true,
          loanAlerts: true,
        },
      },
    });

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Loading your notifications/i)).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText(/Overdue Installment: Bazaar Credit/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Mark Read/i }));
    await waitFor(() => {
      expect(mockMarkAsRead).toHaveBeenCalledWith('n10');
    });

    fireEvent.click(screen.getByLabelText(/Repayment Reminders/i));
    await waitFor(() => {
      expect(mockUpdatePrefs).toHaveBeenCalledWith({ repaymentReminders: false });
    });

    fireEvent.click(screen.getByRole('button', { name: /Delete Overdue Installment/i }));
    await waitFor(() => {
      expect(mockDeleteNotification).toHaveBeenCalledWith('n10');
    });
  });

  test('NotificationsPage renders empty state when there are no notifications', async () => {
    mockGetNotifications.mockResolvedValue({
      data: { unreadCount: 0, notifications: [] },
    });
    mockGetPrefs.mockResolvedValue({
      data: {
        preferences: {
          repaymentReminders: true,
          overdueAlerts: true,
          financialHealthAlerts: true,
          loanAlerts: true,
        },
      },
    });

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/No Notifications Found/i)).toBeTruthy();
    });
  });
});
