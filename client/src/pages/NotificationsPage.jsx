import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
  Settings2,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import {
  clearReadNotifications,
  deleteNotification,
  getNotificationPreferences,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  syncNotifications,
  updateNotificationPreferences,
} from '../services/notificationService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import {
  formatNotificationCategory,
  formatRelativeTime,
  getPriorityBadgeClass,
} from '../utils/formatters';

const PREFERENCE_OPTIONS = [
  {
    key: 'repaymentReminders',
    label: 'Repayment Reminders',
    desc: 'Upcoming installment reminders and payments due today',
  },
  {
    key: 'overdueAlerts',
    label: 'Overdue Alerts',
    desc: 'Missed deadline and overdue installment warnings',
  },
  {
    key: 'financialHealthAlerts',
    label: 'Financial Health Alerts',
    desc: 'Significant Financial Health Score changes and low-score warnings',
  },
  {
    key: 'loanAlerts',
    label: 'Loan-Related Alerts',
    desc: 'High interest burden, debt surge, and loan completion milestones',
  },
];

export const NotificationsPage = () => {
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');

  const [preferences, setPreferences] = useState({
    repaymentReminders: true,
    overdueAlerts: true,
    financialHealthAlerts: true,
    loanAlerts: true,
  });

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [notifRes, prefRes] = await Promise.all([
        getNotifications({ filter, category, priority, limit: 50 }),
        getNotificationPreferences(),
      ]);
      setNotifications(notifRes.data?.notifications || []);
      setUnreadCount(notifRes.data?.unreadCount || 0);
      if (prefRes.data?.preferences) {
        setPreferences(prefRes.data.preferences);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [filter, category, priority]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncNotifications();
      showToast(res.message || 'Notifications synced.', 'info');
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to sync notifications.'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to mark notification as read.'), 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to mark all as read.'), 'error');
    }
  };

  const handleDelete = async (id, wasUnread) => {
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (wasUnread) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      showToast('Notification deleted.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to delete notification.'), 'error');
    }
  };

  const handleClearRead = async () => {
    try {
      await clearReadNotifications();
      setNotifications((prev) => prev.filter((n) => !n.isRead));
      showToast('Cleared read notifications.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to clear read notifications.'), 'error');
    }
  };

  const handleTogglePreference = async (key) => {
    const nextPrefs = {
      ...preferences,
      [key]: !preferences[key],
    };
    setPreferences(nextPrefs);
    setSavingPrefs(true);
    try {
      const res = await updateNotificationPreferences({ [key]: nextPrefs[key] });
      if (res.data?.preferences) {
        setPreferences(res.data.preferences);
      }
      showToast('Notification preferences updated.', 'success');
    } catch (err) {
      // Revert on failure
      setPreferences(preferences);
      showToast(getApiErrorMessage(err, 'Failed to save notification preferences.'), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <DashboardLayout
      title="Notification Center"
      subtitle="Repayment reminders, overdue alerts, financial health changes, and alert preferences"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Filter & Action Toolbar */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.85rem',
            padding: '1rem 1.25rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }} role="group" aria-label="Notification read filter">
            {[
              { value: 'all', label: 'All' },
              { value: 'unread', label: `Unread (${unreadCount})` },
              { value: 'read', label: 'Read' },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={`btn btn-sm ${filter === tab.value ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFilter(tab.value)}
              >
                {tab.label}
              </button>
            ))}

            <select
              aria-label="Filter by category"
              className="form-select"
              style={{ width: 'auto', padding: '0.38rem 0.65rem', fontSize: '0.82rem' }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="repayment_reminder">Repayment Reminder</option>
              <option value="overdue_alert">Overdue Alert</option>
              <option value="financial_health">Financial Health</option>
              <option value="loan_alert">Loan Alert</option>
            </select>

            <select
              aria-label="Filter by priority"
              className="form-select"
              style={{ width: 'auto', padding: '0.38rem 0.65rem', fontSize: '0.82rem' }}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleSync}
              disabled={syncing}
            >
              <RefreshCw size={14} />
              <span>{syncing ? 'Checking...' : 'Check Alerts'}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={14} />
              <span>Mark All Read</span>
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleClearRead}
            >
              <Trash2 size={14} />
              <span>Clear Read</span>
            </button>
          </div>
        </div>

        {/* Notifications List */}
        {loading ? (
          <LoadingState message="Loading your notifications..." />
        ) : error ? (
          <ErrorBanner message={error} onRetry={loadData} />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No Notifications Found"
            description={
              filter !== 'all' || category || priority
                ? 'No notifications match your current filter selection.'
                : 'You have no notifications right now. Click "Check Alerts" to evaluate upcoming schedules.'
            }
            action={
              filter !== 'all' || category || priority ? (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setFilter('all');
                    setCategory('');
                    setPriority('');
                  }}
                >
                  Reset Filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={handleSync} disabled={syncing}>
                  <RefreshCw size={15} />
                  <span>Check Alerts Now</span>
                </button>
              )
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map((item) => {
              const loanId = item.loan?._id || item.loan;
              return (
                <div
                  key={item._id}
                  className="card"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    borderColor: item.isRead
                      ? 'var(--border-subtle)'
                      : 'rgba(20, 184, 166, 0.35)',
                    background: item.isRead
                      ? undefined
                      : 'linear-gradient(180deg, rgba(20, 184, 166, 0.08) 0%, rgba(15, 23, 42, 0.96) 100%)',
                  }}
                >
                  <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      {!item.isRead && (
                        <span
                          aria-label="Unread"
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: 'var(--teal-400)',
                          }}
                        />
                      )}
                      <span className="fw-700" style={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </span>
                      <span className={`badge ${getPriorityBadgeClass(item.priority)}`}>
                        {item.priority}
                      </span>
                      <span className="badge badge-planned">
                        {formatNotificationCategory(item.category)}
                      </span>
                    </div>
                    <p className="text-sm text-secondary" style={{ margin: '0 0 0.35rem' }}>
                      {item.description}
                    </p>
                    <div className="text-xs text-muted">
                      {formatRelativeTime(item.createdAt)}
                      {item.loan?.lenderName ? ` • Loan: ${item.loan.lenderName}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {loanId && (
                      <Link to={`/loans/${loanId}/analysis`} className="btn btn-outline btn-sm">
                        View Loan
                      </Link>
                    )}
                    {!item.isRead && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleMarkAsRead(item._id)}
                      >
                        <Check size={14} />
                        <span>Mark Read</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: 'var(--red-400)' }}
                      onClick={() => handleDelete(item._id, !item.isRead)}
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Notification Preferences */}
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Settings2 size={18} color="var(--teal-400)" />
              <h3 className="card-title">Notification Preferences</h3>
            </div>
            {savingPrefs && <span className="text-xs text-muted">Saving...</span>}
          </div>

          <div className="two-col-grid">
            {PREFERENCE_OPTIONS.map((opt) => (
              <label
                key={opt.key}
                className="surface-tile"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div className="fw-600 text-sm" style={{ color: 'var(--text-primary)' }}>
                    {opt.label}
                  </div>
                  <div className="text-xs text-muted">{opt.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(preferences[opt.key])}
                  onChange={() => handleTogglePreference(opt.key)}
                  aria-label={opt.label}
                  style={{ width: 18, height: 18, accentColor: '#14b8a6', cursor: 'pointer' }}
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
