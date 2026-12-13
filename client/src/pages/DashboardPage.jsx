import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Calculator,
  Calendar,
  CheckCircle2,
  HeartPulse,
  IndianRupee,
  Lightbulb,
  ListOrdered,
  Percent,
  PlusCircle,
  Receipt,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatCard } from '../components/StatCard';
import { RiskBadge } from '../components/RiskBadge';
import { DashboardCharts } from '../components/charts/DashboardCharts';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { getDashboardAnalytics } from '../services/analysisService';
import { getLoans } from '../services/loanService';
import { getApiErrorMessage } from '../services/api';
import { buildDashboardAnalytics } from '../utils/dashboardInsights';
import {
  formatCurrency,
  formatDate,
  formatFrequency,
  formatPercent,
  formatStatus,
  getStatusBadgeClass,
} from '../utils/formatters';

export const DashboardPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, loansRes] = await Promise.all([
        getDashboardAnalytics(),
        getLoans({ limit: 100, sortBy: 'createdAt', order: 'desc' }),
      ]);
      setDashboard(dashRes.data);
      setLoans(loansRes.data.loans || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = dashboard?.summary;
  const recentLoans = dashboard?.recentLoans || [];

  const analytics = useMemo(
    () => buildDashboardAnalytics(summary, loans),
    [summary, loans]
  );

  return (
    <DashboardLayout
      title="Financial Overview"
      subtitle="Live MongoDB portfolio intelligence, repayment trends, and risk alerts"
    >
      {loading ? (
        <LoadingState message="Calculating your real-time portfolio analytics..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadDashboard} />
      ) : !summary || summary.totalLoans === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No Loans Recorded Yet"
          description="Record your first loan to unlock real-time interest analysis, repayment trends, financial health scoring, and risk alerts."
          action={
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link to="/loans/new" className="btn btn-primary">
                <PlusCircle size={17} />
                <span>Add Your First Loan</span>
              </Link>
              <Link to="/calculator" className="btn btn-outline">
                Open Loan Calculator
              </Link>
            </div>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {/* Quick Action Strip */}
          <div
            className="card"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              padding: '1rem 1.25rem',
            }}
          >
            <div>
              <div className="fw-700" style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                Portfolio Command Center
              </div>
              <div className="text-xs text-muted">
                Estimated active monthly commitment:{' '}
                <strong style={{ color: 'var(--teal-400)' }}>
                  {formatCurrency(analytics.totalMonthlyCommitment)}/mo
                </strong>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              <Link to="/loans/new" className="btn btn-primary btn-sm">
                <PlusCircle size={15} />
                <span>Add New Loan</span>
              </Link>
              <Link to="/repayments" className="btn btn-outline btn-sm">
                <Receipt size={15} />
                <span>Record Repayment</span>
              </Link>
              <Link to="/calculator" className="btn btn-outline btn-sm">
                <Calculator size={15} />
                <span>Simulate Offer</span>
              </Link>
              <Link to="/loans" className="btn btn-navy btn-sm">
                <ListOrdered size={15} />
                <span>My Loans ({summary.totalLoans})</span>
              </Link>
            </div>
          </div>

          {/* 5 Primary Summary Cards */}
          <div className="kpi-grid-5">
            <StatCard
              label="Total Amount Borrowed"
              value={formatCurrency(summary.totalBorrowed)}
              subtext={`Across ${summary.totalLoans} recorded loan(s)`}
              icon={IndianRupee}
              tone="navy"
            />
            <StatCard
              label="Outstanding Loan Balance"
              value={formatCurrency(analytics.outstandingBalance)}
              subtext="Total due on non-completed loans"
              icon={Wallet}
              tone="teal"
            />
            <StatCard
              label="Total Interest"
              value={formatCurrency(summary.totalInterest)}
              subtext={`+ ${formatCurrency(summary.totalAdditionalCharges)} in fees`}
              icon={Percent}
              tone="amber"
            />
            <StatCard
              label="Active Loans"
              value={summary.activeLoansCount}
              subtext={`${summary.overdueLoansCount} overdue • ${summary.completedLoansCount} closed`}
              icon={Activity}
              tone={summary.overdueLoansCount > 0 ? 'red' : 'emerald'}
            />
            <StatCard
              label="Financial Health Score"
              value={
                analytics.financialHealthScore !== null
                  ? `${analytics.financialHealthScore}/100`
                  : '—'
              }
              subtext={`${analytics.healthLabel} (derived from risk)`}
              icon={HeartPulse}
              tone={analytics.healthTone}
            />
          </div>

          {/* 4 Interactive Charts */}
          <DashboardCharts charts={dashboard.charts} analytics={analytics} />

          {/* High-Risk Alerts & Financial Insights */}
          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShieldAlert size={18} color="var(--red-400)" />
                  <h3 className="card-title">High-Risk Loan Alerts</h3>
                </div>
                <span className="badge badge-critical">
                  {analytics.highRiskAlerts.length} Alert(s)
                </span>
              </div>

              {analytics.highRiskAlerts.length === 0 ? (
                <div className="alert alert-success">
                  <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                  <span>No High or Critical risk loans detected across your portfolio.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {analytics.highRiskAlerts.slice(0, 4).map((loan) => (
                    <div
                      key={loan._id}
                      className="surface-tile"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        borderColor: 'rgba(239, 68, 68, 0.25)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span className="fw-600">{loan.lenderName}</span>
                          <RiskBadge
                            category={loan.riskAssessment?.riskCategory}
                            score={loan.riskAssessment?.riskScore}
                          />
                        </div>
                        <p className="text-xs text-muted" style={{ margin: '0.3rem 0 0' }}>
                          {loan.riskAssessment?.warnings?.[0] ||
                            loan.riskAssessment?.reasons?.[0] ||
                            `Effective annual rate: ${formatPercent(loan.calculation?.allInEffectiveAnnualRate)}`}
                        </p>
                      </div>
                      <Link
                        to={`/loans/${loan._id}/analysis`}
                        className="btn btn-outline btn-sm"
                        style={{ flexShrink: 0 }}
                      >
                        Inspect
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Lightbulb size={18} color="var(--teal-400)" />
                  <h3 className="card-title">Financial Insights</h3>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {analytics.insights.map((insight, idx) => (
                  <div
                    key={idx}
                    className={`alert ${
                      insight.tone === 'warning'
                        ? 'alert-warning'
                        : insight.tone === 'success'
                        ? 'alert-success'
                        : 'alert-info'
                    }`}
                    style={{ flexDirection: 'column', gap: '0.25rem' }}
                  >
                    <div className="fw-700" style={{ fontSize: '0.85rem' }}>
                      {insight.title}
                    </div>
                    <div style={{ fontSize: '0.84rem' }}>{insight.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Upcoming Repayments */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={18} color="var(--teal-400)" />
                  <span>Upcoming Repayments (Schedule Estimate)</span>
                </h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Next estimated payment dates calculated from each active loan&apos;s start date and frequency
                </p>
              </div>
              <Link to="/loans" className="btn btn-outline btn-sm">
                Manage Loans
              </Link>
            </div>

            {analytics.upcomingRepayments.length === 0 ? (
              <p className="text-muted text-sm" style={{ margin: 0 }}>
                No active or overdue loans with upcoming repayments.
              </p>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Lender</th>
                      <th>Estimated Next Due</th>
                      <th>Frequency</th>
                      <th>Installment Amount</th>
                      <th>Status</th>
                      <th>Risk</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.upcomingRepayments.map((item) => (
                      <tr key={item.id}>
                        <td className="fw-600" style={{ color: 'var(--text-primary)' }}>
                          {item.lenderName}
                        </td>
                        <td>{formatDate(item.nextDueDate)}</td>
                        <td>{formatFrequency(item.frequency)}</td>
                        <td className="fw-600">{formatCurrency(item.amountDue)}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(item.status)}`}>
                            {formatStatus(item.status)}
                          </span>
                        </td>
                        <td>
                          <RiskBadge category={item.riskCategory} />
                        </td>
                        <td>
                          <Link
                            to={`/loans/${item.id}/analysis`}
                            className="btn btn-outline btn-sm"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Loans */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Recent Loans</h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Latest loans persisted in MongoDB Atlas
                </p>
              </div>
              <Link to="/loans" className="btn btn-outline btn-sm">
                <span>View All Loans</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lender</th>
                    <th>Loan Date</th>
                    <th>Principal</th>
                    <th>Total Repayment</th>
                    <th>All-In EAR</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Risk</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLoans.map((loan) => (
                    <tr key={loan.id}>
                      <td className="fw-600" style={{ color: 'var(--text-primary)' }}>
                        {loan.lenderName}
                      </td>
                      <td>{formatDate(loan.loanDate)}</td>
                      <td>{formatCurrency(loan.principalAmount)}</td>
                      <td className="fw-600">{formatCurrency(loan.totalRepayment)}</td>
                      <td>{formatPercent(loan.effectiveAnnualRate)}</td>
                      <td>{formatFrequency(loan.repaymentFrequency)}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(loan.repaymentStatus)}`}>
                          {formatStatus(loan.repaymentStatus)}
                        </span>
                      </td>
                      <td>
                        <RiskBadge category={loan.riskCategory} score={loan.riskScore} />
                      </td>
                      <td>
                        <Link
                          to={`/loans/${loan.id}/analysis`}
                          className="btn btn-outline btn-sm"
                        >
                          Analyze
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
