import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Calendar, LogOut, Mail, Save, ShieldCheck, User } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { updateFinancialProfile } from '../services/financialHealthService';
import { getApiErrorMessage } from '../services/api';
import { formatDate } from '../utils/formatters';

export const ProfilePage = () => {
  const { user, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [financialForm, setFinancialForm] = useState({
    monthlyIncome: '',
    monthlyExpenses: '',
    savingsGoal: '',
    extraDebtBudget: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setFinancialForm({
        monthlyIncome: user.monthlyIncome ?? '',
        monthlyExpenses: user.monthlyExpenses ?? '',
        savingsGoal: user.savingsGoal ?? '',
        extraDebtBudget: user.extraDebtBudget ?? '',
      });
    }
  }, [user]);

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.', 'info');
    navigate('/login');
  };

  const handleSaveFinancialProfile = async (e) => {
    e.preventDefault();
    setError('');

    const income = Number(financialForm.monthlyIncome);
    if (!financialForm.monthlyIncome || !Number.isFinite(income) || income <= 0) {
      setError('Monthly gross income must be greater than 0.');
      return;
    }

    setSaving(true);
    try {
      await updateFinancialProfile({
        monthlyIncome: income,
        monthlyExpenses:
          financialForm.monthlyExpenses === '' ? null : Number(financialForm.monthlyExpenses),
        savingsGoal:
          financialForm.savingsGoal === '' ? null : Number(financialForm.savingsGoal),
        extraDebtBudget:
          financialForm.extraDebtBudget === '' ? 0 : Number(financialForm.extraDebtBudget),
      });
      await refreshUser();
      showToast('Financial profile updated.', 'success');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update financial profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Account & Financial Profile"
      subtitle="Manage your KhataShield account details, monthly income preferences, and session security"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="two-col-grid" style={{ alignItems: 'start' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 className="card-title">Borrower Profile</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <User size={18} color="var(--teal-400)" />
                <div>
                  <div className="text-xs text-muted">Full Name</div>
                  <div className="fw-600">{user?.name || '—'}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Mail size={18} color="var(--teal-400)" />
                <div>
                  <div className="text-xs text-muted">Email Address</div>
                  <div className="fw-600">{user?.email || '—'}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Briefcase size={18} color="var(--teal-400)" />
                <div>
                  <div className="text-xs text-muted">Business or Occupation</div>
                  <div className="fw-600">{user?.businessOrOccupation || 'Not specified'}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Calendar size={18} color="var(--teal-400)" />
                <div>
                  <div className="text-xs text-muted">Account Created</div>
                  <div className="fw-600">{formatDate(user?.createdAt)}</div>
                </div>
              </div>
            </div>

            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" className="btn btn-danger" onClick={handleLogout}>
                <LogOut size={16} />
                <span>Log Out of KhataShield</span>
              </button>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <ShieldCheck size={22} color="var(--emerald-400)" />
              <h3 className="card-title">Data Privacy &amp; Security</h3>
            </div>
            <p className="text-sm text-muted" style={{ margin: 0 }}>
              Every loan record, repayment, and financial health metric is isolated to your
              authenticated user account inside MongoDB Atlas.
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
              <li style={{ marginBottom: '0.35rem' }}>Passwords are hashed using bcrypt before storage.</li>
              <li style={{ marginBottom: '0.35rem' }}>API access is authenticated using signed JWT tokens.</li>
              <li>Other users cannot view, edit, or delete your loan or repayment records.</li>
            </ul>
          </div>
        </div>

        {/* Financial Profile Settings */}
        <form onSubmit={handleSaveFinancialProfile} className="card" noValidate>
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <h3 className="card-title">Monthly Income &amp; Planning Preferences</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Used for Debt-to-Income analysis, Financial Health Score, and Debt-Free Planner defaults
              </p>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>

          {error && (
            <div style={{ marginBottom: '1rem' }}>
              <ErrorBanner message={error} />
            </div>
          )}

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="prof-income">
                Monthly Gross Income (₹) *
              </label>
              <input
                id="prof-income"
                type="number"
                min="1"
                step="any"
                className="form-input"
                placeholder="e.g., 25000"
                value={financialForm.monthlyIncome}
                onChange={(e) =>
                  setFinancialForm((prev) => ({ ...prev, monthlyIncome: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-expenses">
                Monthly Living Expenses (₹)
              </label>
              <input
                id="prof-expenses"
                type="number"
                min="0"
                step="any"
                className="form-input"
                placeholder="Optional"
                value={financialForm.monthlyExpenses}
                onChange={(e) =>
                  setFinancialForm((prev) => ({ ...prev, monthlyExpenses: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-savings">
                Monthly Savings Goal (₹)
              </label>
              <input
                id="prof-savings"
                type="number"
                min="0"
                step="any"
                className="form-input"
                placeholder="Optional"
                value={financialForm.savingsGoal}
                onChange={(e) =>
                  setFinancialForm((prev) => ({ ...prev, savingsGoal: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-extra-budget">
                Extra Monthly Debt Budget (₹)
              </label>
              <input
                id="prof-extra-budget"
                type="number"
                min="0"
                step="any"
                className="form-input"
                placeholder="Optional"
                value={financialForm.extraDebtBudget}
                onChange={(e) =>
                  setFinancialForm((prev) => ({ ...prev, extraDebtBudget: e.target.value }))
                }
              />
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
