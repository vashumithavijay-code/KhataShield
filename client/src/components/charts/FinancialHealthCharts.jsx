import './chartSetup';
import { Bar, Doughnut } from 'react-chartjs-2';

const TICK_COLOR = '#94a3b8';
const GRID_COLOR = 'rgba(148, 163, 184, 0.1)';
const LEGEND_COLOR = '#cbd5e1';

export const FinancialHealthCharts = ({ dtiAnalysis, debtOverview }) => {
  const loanWise = (debtOverview?.loanWiseBurden || []).slice(0, 6);
  const hasIncome = dtiAnalysis?.isIncomeProvided;
  const monthlyObligations = dtiAnalysis?.monthlyRepaymentObligations || 0;
  const remainingIncome = Math.max(0, dtiAnalysis?.remainingIncomeAfterRepayments || 0);

  // 1. Income vs Repayment Chart
  const incomeRepayData = {
    labels: ['Monthly Loan Obligations', 'Remaining Monthly Income'],
    datasets: [
      {
        data: [monthlyObligations, remainingIncome],
        backgroundColor: ['#f59e0b', '#10b981'],
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, usePointStyle: true, color: LEGEND_COLOR },
      },
    },
  };

  // 2. Outstanding Debt Breakdown (Paid vs Remaining per loan)
  const outstandingData = {
    labels: loanWise.map((l) =>
      l.lenderName.length > 15 ? `${l.lenderName.slice(0, 14)}…` : l.lenderName
    ),
    datasets: [
      {
        label: 'Paid (₹)',
        data: loanWise.map((l) => l.totalPaid),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
      {
        label: 'Outstanding Balance (₹)',
        data: loanWise.map((l) => l.remainingBalance),
        backgroundColor: '#14b8a6',
        borderRadius: 6,
      },
    ],
  };

  // 3. Loan-wise Interest Burden (Principal vs Interest & Fees)
  const interestBurdenData = {
    labels: loanWise.map((l) =>
      l.lenderName.length > 15 ? `${l.lenderName.slice(0, 14)}…` : l.lenderName
    ),
    datasets: [
      {
        label: 'Principal (₹)',
        data: loanWise.map((l) => l.principalAmount),
        backgroundColor: '#38bdf8',
        borderRadius: 6,
      },
      {
        label: 'Interest + Charges (₹)',
        data: loanWise.map((l) => l.totalInterest + l.additionalCharges),
        backgroundColor: '#f59e0b',
        borderRadius: 6,
      },
    ],
  };

  const stackedBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, usePointStyle: true, color: LEGEND_COLOR },
      },
    },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { color: TICK_COLOR } },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: GRID_COLOR },
        ticks: {
          color: TICK_COLOR,
          callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`,
        },
      },
    },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Outstanding Debt Breakdown</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Actual payments made vs. remaining debt across loans
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {loanWise.length > 0 ? (
              <Bar data={outstandingData} options={stackedBarOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No loans recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Income vs. Monthly Repayments</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Share of monthly income allocated to scheduled debt
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {hasIncome ? (
              <Doughnut data={incomeRepayData} options={doughnutOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                Enter your monthly income above to visualize income allocation.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Loan-Wise Interest &amp; Fee Burden</h3>
            <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
              Original principal compared against total interest and additional charges per lender
            </p>
          </div>
        </div>
        <div style={{ height: 260 }}>
          {loanWise.length > 0 ? (
            <Bar data={interestBurdenData} options={stackedBarOptions} />
          ) : (
            <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
              Record loans to compare interest burdens.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
