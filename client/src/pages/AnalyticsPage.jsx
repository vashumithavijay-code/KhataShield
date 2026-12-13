import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  IndianRupee,
  Info,
  Lightbulb,
  Percent,
  PlusCircle,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatCard } from '../components/StatCard';
import { RiskBadge } from '../components/RiskBadge';
import { AnalyticsCharts } from '../components/charts/AnalyticsCharts';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import {
  getAnalyticsInsights,
  getAnalyticsOverview,
  getFinancialForecast,
  getLoanComparison,
} from '../services/analyticsService';
import { getApiErrorMessage } from '../services/api';
import {
  formatCurrency,
  formatDate,
  formatFrequency,
  formatPercent,
  formatStatus,
  getStatusBadgeClass,
} from '../utils/formatters';

const DATE_RANGES = [
  { value: '30d', label: 'Last 30 Days' },
  { value: '3m', label: 'Last 3 Months' },
  { value: '6m', label: 'Last 6 Months' },
  { value: '12m', label: 'Last 12 Months' },
  { value: 'all', label: 'All Time' },
];

export const AnalyticsPage = () => {
  const [range, setRange] = useState('all');
  const [extraBudgetInput, setExtraBudgetInput] = useState('1000');

  const [overview, setOverview] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [insights, setInsights] = useState([]);

  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async (selectedRange, budgetVal) => {
    setLoading(true);
    setError('');
    try {
      const parsedBudget = Math.max(0, Number(budgetVal) || 0);
      const [ovRes, compRes, fcRes, insRes] = await Promise.all([
        getAnalyticsOverview(selectedRange),
        getLoanComparison(selectedRange),
        getFinancialForecast(parsedBudget),
        getAnalyticsInsights(),
      ]);

      setOverview(ovRes.data);
      setComparison(compRes.data);
      setForecast(fcRes.data);
      setInsights(insRes.data?.insights || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load financial analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(range, extraBudgetInput);
  }, [range, loadAnalytics]);

  const handleForecastSubmit = async (e) => {
    e.preventDefault();
    setForecastLoading(true);
    try {
      const parsedBudget = Math.max(0, Number(extraBudgetInput) || 0);
      const res = await getFinancialForecast(parsedBudget);
      setForecast(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to run forecast scenario.'));
    } finally {
      setForecastLoading(false);
    }
  };

  const summary = overview?.summary;
  const highlights = comparison?.highlights;
  const comparisonLoans = comparison?.loans || [];
  const hasAnyLoans = (summary?.totalLoans || 0) > 0 || (forecast?.currentState?.activeLoansCount || 0) > 0;

  return (
    <DashboardLayout
      title="Loan Intelligence & Advanced Analytics"
      subtitle="Deep portfolio trends, loan-by-loan cost comparison, deterministic forecasting, and actionable insights"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Date-Range Filter Bar */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            padding: '0.95rem 1.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <BarChart3 size={18} color="var(--teal-400)" />
            <span className="fw-600 text-sm">Analytics Date Range:</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }} role="group" aria-label="Date range filter">
            {DATE_RANGES.map((opt) => {
              const active = range === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                  aria-pressed={active}
                  onClick={() => setRange(opt.value)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <LoadingState message="Analyzing loans, repayments, and forecasts from MongoDB..." />
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => loadAnalytics(range, extraBudgetInput)} />
        ) : !hasAnyLoans && range === 'all' ? (
          <EmptyState
            icon={TrendingUp}
            title="No Loan Data to Analyze Yet"
            description="Record your first loan and repayments to unlock borrowing trends, loan intelligence comparisons, and deterministic forecasts."
            action={
              <Link to="/loans/new" className="btn btn-primary">
                <PlusCircle size={17} />
                <span>Add Your First Loan</span>
              </Link>
            }
          />
        ) : (
          <>
            {/* Summary KPI Cards */}
            <div className="kpi-grid-5">
              <StatCard
                label="Total Borrowed Amount"
                value={formatCurrency(summary?.totalBorrowedAmount)}
                subtext={`${overview?.rangeLabel || 'All Time'} (${summary?.totalLoans || 0} loan(s))`}
                icon={IndianRupee}
                tone="navy"
              />
              <StatCard
                label="Total Outstanding Debt"
                value={formatCurrency(summary?.totalOutstandingDebt)}
                subtext="Remaining due on active loans"
                icon={Wallet}
                tone="teal"
              />
              <StatCard
                label="Total Amount Repaid"
                value={formatCurrency(summary?.totalAmountRepaid)}
                subtext="Recorded repayments in range"
                icon={CheckCircle2}
                tone="emerald"
              />
              <StatCard
                label="Total Interest Burden"
                value={formatCurrency(summary?.totalInterestBurden)}
                subtext={`+ ${formatCurrency(summary?.totalAdditionalCharges)} in charges`}
                icon={Percent}
                tone="amber"
              />
              <StatCard
                label="Monthly Obligations"
                value={formatCurrency(summary?.monthlyRepaymentObligations)}
                subtext={`${summary?.activeLoansCount || 0} Active • ${summary?.completedLoansCount || 0} Completed`}
                icon={Activity}
                tone={(summary?.overdueLoansCount || 0) > 0 ? 'red' : 'teal'}
              />
            </div>

            {/* 6 Interactive Charts & Progress Visualizations */}
            <AnalyticsCharts charts={overview?.charts} />

            {/* MODULE 3: Loan Intelligence & Comparison */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <div>
                  <h3 className="card-title">Loan Intelligence &amp; Comparison</h3>
                  <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                    Side-by-side normalized comparison across effective rates, remaining balances, and overdue risk
                  </p>
                </div>
              </div>

              {comparison?.comparisonNote && (
                <div className="alert alert-info" style={{ fontSize: '0.82rem' }}>
                  <Info size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{comparison.comparisonNote}</span>
                </div>
              )}

              {/* Intelligence Highlights */}
              {comparisonLoans.length > 0 && (
                <div className="three-col-grid">
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Highest-Interest Loan</div>
                    <div className="fw-700" style={{ marginTop: '0.2rem' }}>
                      {highlights?.highestInterestLoan?.lenderName || '—'}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--amber-400)', marginTop: '0.2rem' }}>
                      {highlights?.highestInterestLoan
                        ? `${formatPercent(highlights.highestInterestLoan.effectiveAnnualRate)} All-In EAR`
                        : 'No loans'}
                    </div>
                  </div>

                  <div className="surface-tile">
                    <div className="text-xs text-muted">Highest Outstanding Balance</div>
                    <div className="fw-700" style={{ marginTop: '0.2rem' }}>
                      {highlights?.highestOutstandingLoan?.lenderName || 'None active'}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--teal-400)', marginTop: '0.2rem' }}>
                      {highlights?.highestOutstandingLoan
                        ? formatCurrency(highlights.highestOutstandingLoan.outstandingBalance)
                        : '₹0 remaining'}
                    </div>
                  </div>

                  <div className="surface-tile">
                    <div className="text-xs text-muted">Overdue / Nearing Completion</div>
                    <div className="fw-700" style={{ marginTop: '0.2rem' }}>
                      {highlights?.overdueLoans?.length || 0} Overdue • {highlights?.nearingCompletionLoans?.length || 0} Near Payoff
                    </div>
                    <div className="text-xs text-muted" style={{ marginTop: '0.2rem' }}>
                      Near payoff = 70%+ repaid
                    </div>
                  </div>
                </div>
              )}

              {comparisonLoans.length === 0 ? (
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  No loans originated within the selected date range.
                </p>
              ) : (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Lender</th>
                        <th>Principal</th>
                        <th>All-In EAR</th>
                        <th>Total Repayment</th>
                        <th>Paid</th>
                        <th>Outstanding</th>
                        <th>Interest</th>
                        <th>Progress</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonLoans.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <div className="fw-600" style={{ color: 'var(--text-primary)' }}>
                              {row.lenderName}
                            </div>
                            <div className="text-xs text-muted">
                              {row.durationLabel} • {formatFrequency(row.repaymentFrequency)}
                            </div>
                          </td>
                          <td>{formatCurrency(row.principalAmount)}</td>
                          <td className="fw-600">{formatPercent(row.effectiveAnnualRate)}</td>
                          <td>{formatCurrency(row.totalRepayment)}</td>
                          <td style={{ color: 'var(--emerald-400)' }}>{formatCurrency(row.amountPaid)}</td>
                          <td className="fw-600">{formatCurrency(row.outstandingBalance)}</td>
                          <td>{formatCurrency(row.totalInterestBurden)}</td>
                          <td>{row.repaymentProgress}%</td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span className={`badge ${getStatusBadgeClass(row.repaymentStatus)}`}>
                                {formatStatus(row.repaymentStatus)}
                              </span>
                              {row.isOverdue && row.overdueInstallmentsCount > 0 && (
                                <span className="badge badge-critical">
                                  {row.overdueInstallmentsCount} Overdue
                                </span>
                              )}
                              <RiskBadge category={row.riskCategory} />
                            </div>
                          </td>
                          <td>
                            <Link to={`/loans/${row.id}/analysis`} className="btn btn-outline btn-sm">
                              Analyze
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* MODULE 4: Financial Forecasting */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="card-header" style={{ flexWrap: 'wrap', marginBottom: 0 }}>
                <div>
                  <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={18} color="var(--teal-400)" />
                    <span>Deterministic Financial Forecasting</span>
                  </h3>
                  <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                    Projected estimates based on current schedules vs. adding extra monthly payments (read-only)
                  </p>
                </div>

                <form onSubmit={handleForecastSubmit} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <label htmlFor="forecast-extra" className="text-xs text-muted">
                    Extra/mo (₹):
                  </label>
                  <input
                    id="forecast-extra"
                    type="number"
                    min="0"
                    step="any"
                    className="form-input"
                    style={{ width: '120px', padding: '0.38rem 0.65rem' }}
                    value={extraBudgetInput}
                    onChange={(e) => setExtraBudgetInput(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={forecastLoading}>
                    <Sparkles size={14} />
                    <span>{forecastLoading ? 'Running...' : 'Forecast'}</span>
                  </button>
                </form>
              </div>

              {forecast && (
                <>
                  <div className="three-col-grid">
                    <div className="surface-tile">
                      <div className="text-xs text-muted">Current Behavior Payoff</div>
                      <div className="fw-700" style={{ fontSize: '1.15rem', marginTop: '0.2rem' }}>
                        {forecast.currentBehaviorForecast.monthsToDebtFree} Month(s)
                      </div>
                      <div className="text-xs text-muted">
                        Est. {formatDate(forecast.currentBehaviorForecast.projectedDebtFreeDate)} at{' '}
                        {formatCurrency(forecast.currentBehaviorForecast.monthlyPayment)}/mo
                      </div>
                    </div>

                    <div
                      className="surface-tile"
                      style={{ backgroundColor: 'var(--teal-glow)', borderColor: 'rgba(20, 184, 166, 0.3)' }}
                    >
                      <div className="text-xs" style={{ color: 'var(--teal-400)' }}>
                        With +{formatCurrency(forecast.additionalPaymentForecast.extraMonthlyBudget)}/mo Extra
                      </div>
                      <div className="fw-700" style={{ fontSize: '1.15rem', color: 'var(--teal-400)', marginTop: '0.2rem' }}>
                        {forecast.additionalPaymentForecast.monthsToDebtFree} Month(s)
                        {forecast.additionalPaymentForecast.monthsSaved > 0 && (
                          <span style={{ fontSize: '0.82rem', marginLeft: '0.4rem' }}>
                            (Saves {forecast.additionalPaymentForecast.monthsSaved} mo)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-secondary">
                        Est. {formatDate(forecast.additionalPaymentForecast.projectedDebtFreeDate)} at{' '}
                        {formatCurrency(forecast.additionalPaymentForecast.monthlyPayment)}/mo
                      </div>
                    </div>

                    <div className="surface-tile">
                      <div className="text-xs text-muted">Next 30-Day Scheduled Obligations</div>
                      <div className="fw-700" style={{ fontSize: '1.15rem', marginTop: '0.2rem' }}>
                        {formatCurrency(forecast.currentState.upcoming30DayTotal)}
                      </div>
                      <div className="text-xs text-muted">
                        {forecast.currentState.upcomingObligations.length} installment(s) due within 30 days
                      </div>
                    </div>
                  </div>

                  {/* Future Repayment Progress Milestones */}
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Forecast Horizon</th>
                          <th>Current Repayment Behavior</th>
                          <th>With +{formatCurrency(forecast.additionalPaymentForecast.extraMonthlyBudget)}/mo Extra</th>
                        </tr>
                      </thead>
                      <tbody>
                        {forecast.progressForecast.map((row) => (
                          <tr key={row.month}>
                            <td className="fw-600">{row.horizonLabel}</td>
                            <td>{row.currentBehaviorProgress}% projected repaid</td>
                            <td style={{ color: 'var(--teal-400)', fontWeight: 600 }}>
                              {row.extraPaymentProgress}% projected repaid
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {forecast.assumptions.map((note, idx) => (
                      <li key={idx} style={{ marginBottom: '0.25rem' }}>
                        {note}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {/* MODULE 5: Smart Financial Insights */}
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Lightbulb size={18} color="var(--teal-400)" />
                  <h3 className="card-title">Smart Financial Insights</h3>
                </div>
                <span className="text-xs text-muted">Rule-based analysis from your actual records</span>
              </div>

              {insights.length === 0 ? (
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  Record loans and repayments to generate data-backed insights.
                </p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.9rem' }}>
                  {insights.map((ins, idx) => (
                    <div
                      key={idx}
                      className="surface-tile"
                      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.7rem' }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <span className="fw-700 text-sm" style={{ color: 'var(--text-primary)' }}>
                            {ins.title}
                          </span>
                          <span
                            className={`badge ${
                              ins.priority === 'High'
                                ? 'badge-critical'
                                : ins.priority === 'Medium'
                                ? 'badge-moderate'
                                : 'badge-low'
                            }`}
                          >
                            {ins.priority}
                          </span>
                        </div>
                        {ins.relevantLoan && (
                          <div className="text-xs" style={{ color: 'var(--teal-400)', marginBottom: '0.3rem' }}>
                            Loan: {ins.relevantLoan.lenderName}
                          </div>
                        )}
                        <p className="text-xs text-secondary" style={{ margin: '0 0 0.45rem' }}>
                          {ins.description}
                        </p>
                        <div className="text-xs text-muted">
                          <strong>Suggested action:</strong> {ins.suggestedAction}
                        </div>
                      </div>
                      {ins.actionRoute && (
                        <div>
                          <Link to={ins.actionRoute} className="btn btn-outline btn-sm">
                            <span>View Details</span>
                            <ArrowRight size={14} />
                          </Link>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
