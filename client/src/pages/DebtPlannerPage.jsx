import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  PlusCircle,
  Sparkles,
  Target,
  TrendingDown,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatCard } from '../components/StatCard';
import { DebtPlannerCharts } from '../components/charts/DebtPlannerCharts';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { generateDebtPlan } from '../services/financialHealthService';
import { getApiErrorMessage } from '../services/api';
import { formatCurrency, formatDate, formatPercent } from '../utils/formatters';

export const DebtPlannerPage = () => {
  const [extraMonthlyBudget, setExtraMonthlyBudget] = useState('1000');
  const [strategy, setStrategy] = useState('avalanche');
  const [planData, setPlanData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState('');

  const runSimulation = useCallback(async (budgetVal, stratVal, isInitial = false) => {
    if (isInitial) setLoading(true);
    else setSimulating(true);
    setError('');

    try {
      const parsedBudget = Math.max(0, Number(budgetVal) || 0);
      const res = await generateDebtPlan({
        extraMonthlyBudget: parsedBudget,
        strategy: stratVal,
      });
      setPlanData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to simulate debt-free plan.'));
    } finally {
      setLoading(false);
      setSimulating(false);
    }
  }, []);

  useEffect(() => {
    runSimulation('1000', 'avalanche', true);
  }, [runSimulation]);

  const handleSimulate = (e) => {
    e.preventDefault();
    runSimulation(extraMonthlyBudget, strategy, false);
  };

  const activeLoans = planData?.activeLoans || [];
  const selectedPlan = planData?.selectedPlan;
  const comparison = planData?.comparison;
  const assumptions = planData?.assumptions || [];

  return (
    <DashboardLayout
      title="Debt-Free Planner"
      subtitle="Simulate Debt Avalanche vs. Debt Snowball payoff strategies without altering your actual loan records"
    >
      {loading ? (
        <LoadingState message="Building your debt-free payoff simulation..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => runSimulation(extraMonthlyBudget, strategy, true)} />
      ) : activeLoans.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No Active Outstanding Debt"
          description="You currently have no active loans with remaining balances. Record a loan to simulate payoff strategies."
          action={
            <Link to="/loans/new" className="btn btn-primary">
              <PlusCircle size={17} />
              <span>Add a Loan</span>
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Non-Mutation Notice */}
          <div className="alert alert-info">
            <Info size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Simulation Only:</strong> Experimenting with extra monthly budgets and payoff strategies here generates projected estimates and never alters your saved MongoDB loans or actual repayment records.
            </span>
          </div>

          {/* Interactive Strategy & Extra Budget Controls */}
          <form onSubmit={handleSimulate} className="card">
            <div className="card-header">
              <h3 className="card-title">Configure Your Payoff Plan</h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                alignItems: 'end',
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="dp-extra">
                  Additional Monthly Budget (₹)
                </label>
                <input
                  id="dp-extra"
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  value={extraMonthlyBudget}
                  onChange={(e) => setExtraMonthlyBudget(e.target.value)}
                />
                <span className="form-hint">
                  Added on top of {formatCurrency(selectedPlan?.totalMinimumMonthlyPayment)} minimum monthly payments
                </span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="dp-strategy">
                  Repayment Strategy
                </label>
                <select
                  id="dp-strategy"
                  className="form-select"
                  value={strategy}
                  onChange={(e) => {
                    const nextStrat = e.target.value;
                    setStrategy(nextStrat);
                    runSimulation(extraMonthlyBudget, nextStrat, false);
                  }}
                >
                  <option value="avalanche">Debt Avalanche (Highest Interest Rate First)</option>
                  <option value="snowball">Debt Snowball (Smallest Balance First)</option>
                </select>
                <span className="form-hint">
                  Minimum scheduled payments are preserved across every loan
                </span>
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={simulating}>
                  <Sparkles size={16} />
                  <span>{simulating ? 'Simulating...' : 'Recalculate Plan'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Plan Summary KPIs */}
          <div className="kpi-grid">
            <StatCard
              label="Total Outstanding Debt"
              value={formatCurrency(selectedPlan?.totalStartingDebt)}
              subtext={`Across ${activeLoans.length} active loan(s)`}
              icon={Target}
              tone="navy"
            />
            <StatCard
              label="Planned Monthly Payment"
              value={formatCurrency(selectedPlan?.totalMonthlyPlannedPayment)}
              subtext={`Min ${formatCurrency(selectedPlan?.totalMinimumMonthlyPayment)} + Extra ${formatCurrency(selectedPlan?.extraMonthlyBudget)}`}
              icon={TrendingDown}
              tone="teal"
            />
            <StatCard
              label="Estimated Time to Debt-Free"
              value={`${selectedPlan?.monthsToDebtFree || 0} Month(s)`}
              subtext={
                selectedPlan?.monthsSaved > 0
                  ? `Saves ${selectedPlan.monthsSaved} month(s) vs. minimums (${selectedPlan.baselineMonths} mo)`
                  : `Baseline minimums: ${selectedPlan?.baselineMonths || 0} month(s)`
              }
              icon={Clock}
              tone="emerald"
            />
            <StatCard
              label="Projected Debt-Free Date"
              value={formatDate(selectedPlan?.projectedDebtFreeDate)}
              subtext={`Baseline date: ${formatDate(selectedPlan?.baselineDebtFreeDate)}`}
              icon={Calendar}
              tone="amber"
            />
          </div>

          {/* Payoff Trajectory Chart */}
          <DebtPlannerCharts comparison={comparison} selectedStrategy={strategy} />

          {/* Strategy Comparison */}
          <div className="two-col-grid">
            {[
              {
                key: 'avalanche',
                title: 'Debt Avalanche (Highest Rate First)',
                desc: 'Targets high effective interest rate loans first to reduce exposure to expensive borrowing costs.',
                plan: comparison?.avalanche,
              },
              {
                key: 'snowball',
                title: 'Debt Snowball (Smallest Balance First)',
                desc: 'Closes the smallest loan balance first to free up cash flow and build repayment momentum.',
                plan: comparison?.snowball,
              },
            ].map((item) => {
              const isSelected = strategy === item.key;
              const firstLoan = item.plan?.payoffOrder?.[0];
              return (
                <div
                  key={item.key}
                  className="card"
                  style={{
                    borderColor: isSelected ? 'var(--teal-500)' : 'var(--border-subtle)',
                  }}
                >
                  <div className="card-header">
                    <h3 className="card-title">{item.title}</h3>
                    {isSelected && <span className="badge badge-low">Selected</span>}
                  </div>
                  <p className="text-xs text-muted" style={{ margin: '0 0 0.85rem' }}>
                    {item.desc}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                    <div className="surface-tile">
                      <div className="text-xs text-muted">Debt-Free In</div>
                      <div className="fw-700">{item.plan?.monthsToDebtFree} month(s)</div>
                    </div>
                    <div className="surface-tile">
                      <div className="text-xs text-muted">First Loan Closed</div>
                      <div className="fw-700">
                        {firstLoan
                          ? `${firstLoan.lenderName} (Mo ${firstLoan.payoffMonth})`
                          : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Prioritized Payoff Order Table */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  Projected Payoff Order ({strategy === 'avalanche' ? 'Debt Avalanche' : 'Debt Snowball'})
                </h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Active loans ranked by priority with minimum monthly payments preserved
                </p>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>Lender</th>
                    <th>Outstanding Balance</th>
                    <th>All-In EAR</th>
                    <th>Minimum Monthly</th>
                    <th>Projected Payoff</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedPlan?.payoffOrder || []).map((row) => (
                    <tr key={row.loanId}>
                      <td className="fw-700" style={{ color: 'var(--teal-400)' }}>
                        #{row.priorityRank}
                      </td>
                      <td className="fw-600" style={{ color: 'var(--text-primary)' }}>
                        {row.lenderName}
                      </td>
                      <td>{formatCurrency(row.startingBalance)}</td>
                      <td>{formatPercent(row.effectiveAnnualRate)}</td>
                      <td>{formatCurrency(row.minimumMonthlyPayment)}</td>
                      <td>
                        {row.payoffMonth
                          ? `Month ${row.payoffMonth} (${formatDate(row.projectedPayoffDate)})`
                          : 'Beyond 360 months'}
                      </td>
                      <td>
                        <Link to={`/loans/${row.loanId}/analysis`} className="btn btn-outline btn-sm">
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Calculation Assumptions */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Planner Calculation Assumptions</h3>
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {assumptions.map((note, idx) => (
                <li key={idx} style={{ marginBottom: '0.35rem' }}>
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
