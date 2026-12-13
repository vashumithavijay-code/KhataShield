import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  PlusCircle,
  Receipt,
  Settings,
  ShieldCheck,
  Target,
  TrendingUp,
  UserCircle2,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { NotificationBell } from '../components/NotificationBell';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const CORE_NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/loans', label: 'My Loans', icon: ListOrdered, end: true },
  { to: '/repayments', label: 'Repayments', icon: Receipt },
  { to: '/loans/new', label: 'Add New Loan', icon: PlusCircle },
  { to: '/calculator', label: 'Loan Calculator', icon: Calculator },
  { to: '/intelligence', label: 'Loan Intelligence', icon: TrendingUp },
  { to: '/financial-health', label: 'Financial Health', icon: ShieldCheck },
  { to: '/debt-planner', label: 'Debt-Free Planner', icon: Target },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/reports', label: 'Reports', icon: FileText },
];

const UPCOMING_NAV_ITEMS = [];

const ACCOUNT_NAV_ITEMS = [
  { to: '/profile', label: 'Profile', icon: UserCircle2 },
  { to: '/settings', label: 'Settings', icon: Settings, planned: true },
];

const COLLAPSE_KEY = 'khatashield_sidebar_collapsed';

export const DashboardLayout = ({ title, subtitle, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === 'true'
  );
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(COLLAPSE_KEY, String(next));
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.', 'info');
    navigate('/login');
  };

  const renderNavGroup = (items) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          title={collapsed ? item.label : undefined}
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="sidebar-link-main">
            <Icon size={18} style={{ flexShrink: 0 }} />
            {!collapsed && (
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.label}
              </span>
            )}
          </span>
          {!collapsed && item.planned && <span className="badge badge-planned">Soon</span>}
        </NavLink>
      );
    });

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
            <BrandLogo collapsed={collapsed} size="sm" />
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={toggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main Dashboard Navigation">
          {!collapsed && <div className="sidebar-section-label">Workspace</div>}
          {renderNavGroup(CORE_NAV_ITEMS)}

          {UPCOMING_NAV_ITEMS.length > 0 && (
            <>
              {!collapsed && <div className="sidebar-section-label">Upcoming Modules</div>}
              {renderNavGroup(UPCOMING_NAV_ITEMS)}
            </>
          )}

          {!collapsed && <div className="sidebar-section-label">Account</div>}
          {renderNavGroup(ACCOUNT_NAV_ITEMS)}
        </nav>

        <div className="sidebar-footer">
          {!collapsed && (
            <div style={{ marginBottom: '0.75rem', padding: '0 0.4rem' }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {user?.name || 'User'}
              </div>
              <div
                style={{
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                  wordBreak: 'break-all',
                }}
              >
                {user?.email}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Log Out' : undefined}
            className="sidebar-link"
            style={{
              width: '100%',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--red-400)',
            }}
          >
            <span className="sidebar-link-main">
              <LogOut size={18} style={{ flexShrink: 0 }} />
              {!collapsed && <span>Log Out</span>}
            </span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {title}
              </h1>
              {subtitle && (
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <NotificationBell />
            <Link to="/calculator" className="btn btn-outline btn-sm">
              <Calculator size={15} />
              <span>Calculator</span>
            </Link>
            <Link to="/loans/new" className="btn btn-primary btn-sm">
              <PlusCircle size={15} />
              <span>Add Loan</span>
            </Link>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
};
