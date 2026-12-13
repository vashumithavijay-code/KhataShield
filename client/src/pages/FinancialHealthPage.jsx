import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  HeartPulse,
  IndianRupee,
  Info,
  Lightbulb,
  Percent,
  Save,
  Target,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatCard } from '../components/StatCard';
import { FinancialHealthCharts } from '../components/charts/FinancialHealthCharts';
import { LoadingState } from '../components/LoadingState';
import { ErrorBanner } from '../components/ErrorBanner';
import {
  getFinancialHealthOverview,
  updateFinancialProfile,
} from '../services/financialHealthService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { formatCurrency, formatDate, formatPercent } from '../utils/formatters';

const getHealthColor = (category) => {
  switch ((category || '').toLowerCase()) {
    case 'excellent':
      return '#10b981';
    case 'good':
      return '#14b8a6';
    case 'fair':
      return '#f59e0b';
    case 'poor':
      return '#f97316';
    case 'critical':
      return '#ef4444';
    default:
      return '#94a3b8';
  }
};

const getHealthBadgeClass = (category) => {
  switch ((category || '').toLowerCase()) {
    case 'excellent':
    case 'good':
      return 'badge-low';
    case 'fair':
      return 'badge-moderate';
    case 'poor':
      return 'badge-high';
    case 'critical':
      return 'badge-critical';
    default:
      return 'badge-active';
  }
};

export const FinancialHealthPage = () => {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [incomeForm, setIncomeForm] = useState({
    monthlyIncome: '',
    monthlyExpenses: '',
    savingsGoal: '',
    extraDebtBudget: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getFinancialHealthOverview();
      setData(res.data);
      const prof = res.data.profile || {};
      setIncomeForm({
        monthlyIncome: prof.monthlyIncome ?? '',
        monthlyExpenses: prof.monthlyExpenses ?? '',
        savingsGoal: prof.savingsGoal ?? '',
        extraDebtBudget: prof.extraDebtBudget ?? '',
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load financial health analysis.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setIncomeForm((prev) => ({ ...prev, [name]: value }));
    if (profileError) setProfileError('');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');

    const parsedIncome = Number(incomeForm.monthlyIncome);
    if (!incomeForm.monthlyIncome || !Number.isFinite(parsedIncome) || parsedIncome <= 0) {
      setProfileError('Please enter a monthly gross income greater than 0.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        monthlyIncome: parsedIncome,
        monthlyExpenses:
          incomeForm.monthlyExpenses === '' ? null : Number(incomeForm.monthlyExpenses),
        savingsGoal: incomeForm.savingsGoal === '' ? null : Number(incomeForm.savingsGoal),
        extraDebtBudget:
          incomeForm.extraDebtBudget === '' ? 0 : Number(incomeForm.extraDebtBudget),
      };
      const res = await updateFinancialProfile(payload);
      setData((prev) => ({ ...prev, ...res.data }));
      await refreshUser();
      showToast('Financial profile updated and health score recalculated.', 'success');
    } catch (err) {
      setProfileError(getApiErrorMessage(err, 'Failed to update financial profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const healthScore = data?.healthScore;
  const dti = data?.dtiAnalysis;
  const debt = data?.debtOverview;
  const recommendations = data?.recommendations || [];
  const debtFreePreview = data?.debtFreePreview;

  return (
    <DashboardLayout
      title="Financial Health & Debt-to-Income"
      subtitle="Explainable 0–100 financial wellness score, DTI burden analysis, and personalized recommendations"
    >
      {loading ? (
        <LoadingState message="Evaluating your financial health from MongoDB records..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadHealth} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Financial Profile Input Card */}
          <form onSubmit={handleSaveProfile} className="card" noValidate>
            <div className="card-header" style={{ flexWrap: 'wrap' }}>
              <div>
                <h3 className="card-title">Monthly Financial Profile</h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Enter your monthly gross income to calculate accurate Debt-to-Income ratio and Financial Health Score
                </p>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                <Save size={15} />
                <span>{savingProfile ? 'Saving...' : 'Save Financial Profile'}</span>
              </button>
            </div>

            {profileError && (
              <div style={{ marginBottom: '1rem' }}>
                <ErrorBanner message={profileError} />
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '0.9rem',
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="fh-income">
                  Monthly Gross Income (₹) *
                </label>
                <input
                  id="fh-income"
                  name="monthlyIncome"
                  type="number"
                  min="1"
                  step="any"
                  className="form-input"
                  placeholder="e.g., 25000"
                  value={incomeForm.monthlyIncome}
                  onChange={handleProfileChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fh-expenses">
                  Monthly Living Expenses (₹)
                </label>
                <input
                  id="fh-expenses"
                  name="monthlyExpenses"
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  placeholder="Optional"
                  value={incomeForm.monthlyExpenses}
                  onChange={handleProfileChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fh-savings">
                  Monthly Savings Goal (₹)
                </label>
                <input
                  id="fh-savings"
                  name="savingsGoal"
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  placeholder="Optional"
                  value={incomeForm.savingsGoal}
                  onChange={handleProfileChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fh-extra">
                  Extra Monthly Debt Budget (₹)
                </label>
                <input
                  id="fh-extra"
                  name="extraDebtBudget"
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  placeholder="For Debt-Free Planner"
                  value={incomeForm.extraDebtBudget}
                  onChange={handleProfileChange}
                />
              </div>
            </div>
          </form>

          {/* Financial Health Score Card + Debt-to-Income Card */}
          <div className="two-col-grid">
            {/* Large Financial Health Score Card */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <HeartPulse size={20} color="var(--teal-400)" />
                  <h3 className="card-title">Financial Health Score</h3>
                </div>
                <span className={`badge ${getHealthBadgeClass(healthScore?.category)}`}>
                  {healthScore?.category || 'Incomplete Profile'}
                </span>
              </div>

              {healthScore?.status === 'incomplete_profile' ? (
                <div className="alert alert-warning" style={{ flexDirection: 'column', gap: '0.45rem' }}>
                  <div className="fw-700" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <AlertTriangle size={17} />
                    <span>Incomplete Financial Profile</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem' }}>
                    KhataShield does not invent or guess your income. Enter your monthly gross income above to calculate an accurate, explainable Financial Health Score out of 100.
                  </p>
                </div>
              ) : (
                <>
                  <div className="surface-tile">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '2.4rem',
                          fontWeight: 800,
                          lineHeight: 1,
                          color: getHealthColor(healthScore?.category),
                        }}
                      >
                        {healthScore?.score}
                        <span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          {' '}
                          / 100
                        </span>
                      </span>
                      <span className="text-sm fw-600 text-secondary">
                        {healthScore?.category} Health
                      </span>
                    </div>
                    <div
                      style={{
                        height: 10,
                        borderRadius: '999px',
                        backgroundColor: 'rgba(148, 163, 184, 0.16)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${healthScore?.score || 0}%`,
                          height: '100%',
                          backgroundColor: getHealthColor(healthScore?.category),
                          transition: 'width 0.35s ease',
                        }}
                      />
                    </div>
                  </div>

                  {/* Contributing Factors */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {(healthScore?.factors || []).map((f) => {
                      const pct = f.maxPoints > 0 ? (f.points / f.maxPoints) * 100 : 0;
                      return (
                        <div key={f.factor}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                            <span className="fw-600 text-secondary">{f.factor}</span>
                            <span className="text-muted">
                              {f.points} / {f.maxPoints} pts
                            </span>
                          </div>
                          <div
                            style={{
                              height: 6,
                              borderRadius: '999px',
                              backgroundColor: 'rgba(148, 163, 184, 0.14)',
                              margin: '0.25rem 0',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                backgroundColor:
                                  f.impact === 'positive'
                                    ? '#10b981'
                                    : f.impact === 'negative'
                                    ? '#ef4444'
                                    : '#f59e0b',
                              }}
                            />
                          </div>
                          <div className="text-xs text-muted">{f.explanation}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Positive & Negative Drivers */}
                  <div className="two-col-grid" style={{ gap: '0.75rem' }}>
                    <div className="surface-tile">
                      <div className="text-xs fw-700" style={{ color: 'var(--emerald-400)', marginBottom: '0.35rem' }}>
                        What Helped Your Score
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {(healthScore?.positiveDrivers || []).length > 0 ? (
                          healthScore.positiveDrivers.map((item, idx) => <li key={idx}>{item}</li>)
                        ) : (
                          <li>No positive score drivers yet.</li>
                        )}
                      </ul>
                    </div>

                    <div className="surface-tile">
                      <div className="text-xs fw-700" style={{ color: 'var(--amber-400)', marginBottom: '0.35rem' }}>
                        What Lowered Your Score
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {(healthScore?.negativeDrivers || []).length > 0 ? (
                          healthScore.negativeDrivers.map((item, idx) => <li key={idx}>{item}</li>)
                        ) : (
                          <li>No negative deductions detected.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </>
              )}

              <div className="alert alert-info" style={{ fontSize: '0.78rem' }}>
                <Info size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{healthScore?.disclaimer}</span>
              </div>
            </div>

            {/* Debt-to-Income & Debt-Free Estimate Card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="card-header" style={{ marginBottom: 0 }}>
                  <h3 className="card-title">Debt-to-Income (DTI) Analysis</h3>
                  <span className="badge badge-active">{dti?.burdenCategory}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Monthly Gross Income</div>
                    <div className="fw-700" style={{ fontSize: '1.12rem' }}>
                      {dti?.isIncomeProvided ? formatCurrency(dti.monthlyIncome) : 'Not set'}
                    </div>
                  </div>
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Monthly Repayments</div>
                    <div className="fw-700" style={{ fontSize: '1.12rem', color: 'var(--amber-400)' }}>
                      {formatCurrency(dti?.monthlyRepaymentObligations || 0)}
                    </div>
                  </div>
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Debt-to-Income Ratio</div>
                    <div className="fw-700" style={{ fontSize: '1.18rem', color: 'var(--teal-400)' }}>
                      {dti?.isIncomeProvided ? formatPercent(dti.dtiRatio) : '—'}
                    </div>
                  </div>
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Remaining Income</div>
                    <div
                      className="fw-700"
                      style={{
                        fontSize: '1.12rem',
                        color:
                          dti?.remainingIncomeAfterRepayments < 0
                            ? 'var(--red-400)'
                            : 'var(--emerald-400)',
                      }}
                    >
                      {dti?.isIncomeProvided
                        ? formatCurrency(dti.remainingIncomeAfterRepayments)
                        : '—'}
                    </div>
                  </div>
                </div>

                <p className="text-sm text-secondary" style={{ margin: 0 }}>
                  {dti?.explanation}
                </p>
              </div>

              {/* Debt-Free Progress & Date Estimate */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="card-header" style={{ marginBottom: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Target size={18} color="var(--emerald-400)" />
                    <h3 className="card-title">Debt-Free Progress &amp; Estimate</h3>
                  </div>
                  <Link to="/debt-planner" className="btn btn-outline btn-sm">
                    <span>Open Planner</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
                    <span className="text-muted">Overall Debt Paydown Progress</span>
                    <span className="fw-700" style={{ color: 'var(--emerald-400)' }}>
                      {debt?.overallProgressPercentage || 0}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: '999px',
                      backgroundColor: 'rgba(148, 163, 184, 0.16)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${debt?.overallProgressPercentage || 0}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, var(--teal-500), var(--emerald-500))',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <div className="text-xs text-muted">Estimated Debt-Free Date</div>
                    <div className="fw-700" style={{ fontSize: '1.08rem', color: 'var(--teal-400)' }}>
                      {debt?.totalOutstandingDebt > 0
                        ? `${formatDate(debtFreePreview?.projectedDebtFreeDate)} (${debtFreePreview?.monthsToDebtFree} mo)`
                        : 'Debt-Free Now'}
                    </div>
                  </div>
                  <span className="text-xs text-muted">
                    Estimated using Avalanche baseline
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Debt Overview KPI Cards */}
          <div className="kpi-grid">
            <StatCard
              label="Total Original Borrowed"
              value={formatCurrency(debt?.totalOriginalBorrowed)}
              subtext={`${debt?.totalLoans || 0} total loan(s)`}
              icon={IndianRupee}
              tone="navy"
            />
            <StatCard
              label="Total Outstanding Debt"
              value={formatCurrency(debt?.totalOutstandingDebt)}
              subtext={`${debt?.activeLoansCount || 0} active • ${debt?.completedLoansCount || 0} completed`}
              icon={Wallet}
              tone="teal"
            />
            <StatCard
              label="Total Interest Burden"
              value={formatCurrency(debt?.totalInterestBurden)}
              subtext={`Total due: ${formatCurrency(debt?.totalRepaymentAmount)}`}
              icon={Percent}
              tone="amber"
            />
            <StatCard
              label="Monthly Obligations"
              value={formatCurrency(debt?.monthlyRepaymentObligations)}
              subtext={`${debt?.overdueInstallmentsCount || 0} overdue installment(s)`}
              icon={Activity}
              tone={(debt?.overdueInstallmentsCount || 0) > 0 ? 'red' : 'emerald'}
            />
          </div>

          {/* Charts */}
          <FinancialHealthCharts dtiAnalysis={dti} debtOverview={debt} />

          {/* Smart Financial Recommendations */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Lightbulb size={18} color="var(--teal-400)" />
                <h3 className="card-title">Smart Financial Recommendations</h3>
              </div>
            </div>

            {recommendations.length === 0 ? (
              <p className="text-muted text-sm" style={{ margin: 0 }}>
                Record loans and income details to receive tailored financial recommendations.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.9rem' }}>
                {recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="surface-tile"
                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                        <span className="fw-700 text-sm" style={{ color: 'var(--text-primary)' }}>
                          {rec.title}
                        </span>
                        <span
                          className={`badge ${
                            rec.priority === 'high'
                              ? 'badge-critical'
                              : rec.priority === 'medium'
                              ? 'badge-moderate'
                              : 'badge-low'
                          }`}
                        >
                          {rec.priority} priority
                        </span>
                      </div>
                      <p className="text-xs text-secondary" style={{ margin: '0 0 0.5rem' }}>
                        {rec.explanation}
                      </p>
                      <div className="text-xs" style={{ color: 'var(--teal-400)' }}>
                        <strong>Suggested action:</strong> {rec.action}
                      </div>
                    </div>
                    {rec.actionRoute && (
                      <div>
                        <Link to={rec.actionRoute} className="btn btn-outline btn-sm">
                          <span>Take Action</span>
                          <ArrowRight size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
