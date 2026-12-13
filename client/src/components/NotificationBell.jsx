import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService';
import {
  formatNotificationCategory,
  formatRelativeTime,
  getPriorityBadgeClass,
} from '../utils/formatters';

export const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const isMountedRef = useRef(true);
  const navigate = useNavigate();

  const fetchUnread = useCallback(async () => {
    try {
      const res = await getUnreadCount();
      if (isMountedRef.current) {
        setUnreadCount(res.data?.unreadCount || 0);
      }
    } catch {
      // Keep UI quiet on background badge check failure
    }
  }, []);

  const fetchRecent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getNotifications({ limit: 5 });
      if (isMountedRef.current) {
        setRecent(res.data?.notifications || []);
        setUnreadCount(res.data?.unreadCount || 0);
      }
    } catch {
      if (isMountedRef.current) {
        setRecent([]);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    fetchUnread();
    const timer = setInterval(fetchUnread, 60000);
    return () => {
      isMountedRef.current = false;
      clearInterval(timer);
    };
  }, [fetchUnread]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      fetchRecent();
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setUnreadCount(0);
      setRecent((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore silently in dropdown
    }
  };

  const handleItemClick = async (notification) => {
    if (!notification.isRead) {
      try {
        await markNotificationAsRead(notification._id);
        setUnreadCount((c) => Math.max(0, c - 1));
        setRecent((prev) =>
          prev.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n))
        );
      } catch {
        // ignore
      }
    }

    setOpen(false);
    const loanId = notification.loan?._id || notification.loan;
    if (loanId) {
      navigate(`/loans/${loanId}/analysis`);
    } else {
      navigate('/notifications');
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className="btn btn-outline btn-sm"
        style={{ position: 'relative', padding: '0.45rem 0.62rem' }}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span
            data-testid="unread-badge"
            style={{
              position: 'absolute',
              top: -6,
              right: -6,
              minWidth: 18,
              height: 18,
              padding: '0 5px',
              borderRadius: '999px',
              backgroundColor: 'var(--red-500)',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-canvas)',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Recent notifications"
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 0.5rem)',
            width: '340px',
            maxWidth: 'calc(100vw - 2rem)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 80,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.85rem 1rem',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span className="fw-700 text-sm">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', color: 'var(--teal-400)' }}
                onClick={handleMarkAll}
              >
                <CheckCheck size={14} />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
            {loading ? (
              <div className="text-muted text-sm" style={{ padding: '1.25rem', textAlign: 'center' }}>
                Loading notifications...
              </div>
            ) : recent.length === 0 ? (
              <div className="text-muted text-sm" style={{ padding: '1.5rem 1rem', textAlign: 'center' }}>
                You are all caught up. No notifications yet.
              </div>
            ) : (
              recent.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    background: item.isRead ? 'transparent' : 'rgba(20, 184, 166, 0.06)',
                    border: 'none',
                    borderBottom: '1px solid var(--border-subtle)',
                    padding: '0.8rem 1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                    color: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="fw-600 text-xs" style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      {!item.isRead && (
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            backgroundColor: 'var(--teal-400)',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      {item.title}
                    </span>
                    <span className={`badge ${getPriorityBadgeClass(item.priority)}`}>
                      {item.priority}
                    </span>
                  </div>
                  <div className="text-xs text-muted" style={{ lineHeight: 1.4 }}>
                    {item.description}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                    <span>{formatNotificationCategory(item.category)}</span>
                    <span>{formatRelativeTime(item.createdAt)}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          <div
            style={{
              padding: '0.7rem 1rem',
              textAlign: 'center',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-2)',
            }}
          >
            <Link
              to="/notifications"
              className="text-xs fw-600"
              style={{ color: 'var(--teal-400)' }}
              onClick={() => setOpen(false)}
            >
              View All Notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
