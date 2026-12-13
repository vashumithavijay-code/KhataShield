import './chartSetup';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

const TICK_COLOR = '#94a3b8';
const GRID_COLOR = 'rgba(148, 163, 184, 0.1)';
const LEGEND_COLOR = '#cbd5e1';

export const RepaymentCharts = ({ charts }) => {
  const trends = charts?.monthlyPaymentTrends || [];
  const paidVsOutstanding = charts?.paidVsOutstandingByLoan || [];
  const statusDist = charts?.paymentStatusDistribution || {
    Paid: 0,
    'Partially Paid': 0,
    Pending: 0,
    Overdue: 0,
  };

  const trendData = {
    labels: trends.map((t) => t.label),
    datasets: [
      {
        label: 'Recorded Payments (₹)',
        data: trends.map((t) => t.amountPaid),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.18)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: '#34d399',
      },
    ],
  };

  const trendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, usePointStyle: true, color: LEGEND_COLOR },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: TICK_COLOR } },
      y: {
        beginAtZero: true,
        grid: { color: GRID_COLOR },
        ticks: {
          color: TICK_COLOR,
          callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`,
        },
      },
    },
  };

  const paidVsOutstandingData = {
    labels: paidVsOutstanding.map((item) =>
      item.lenderName.length > 15 ? `${item.lenderName.slice(0, 14)}…` : item.lenderName
    ),
    datasets: [
      {
        label: 'Amount Paid (₹)',
        data: paidVsOutstanding.map((item) => item.totalPaid),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
      {
        label: 'Remaining Balance (₹)',
        data: paidVsOutstanding.map((item) => item.remainingBalance),
        backgroundColor: '#0d9488',
        borderRadius: 6,
      },
    ],
  };

  const barOptions = {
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

  const statusData = {
    labels: ['Paid', 'Partially Paid', 'Pending', 'Overdue'],
    datasets: [
      {
        data: [
          statusDist.Paid || 0,
          statusDist['Partially Paid'] || 0,
          statusDist.Pending || 0,
          statusDist.Overdue || 0,
        ],
        backgroundColor: ['#10b981', '#f59e0b', '#38bdf8', '#ef4444'],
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Monthly Payment Trends</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Actual repayments recorded per month across all loans
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {trends.length > 0 ? (
              <Line data={trendData} options={trendOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                Record repayments to view monthly payment trends.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Payment Status Distribution</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Installment statuses across your loan schedules
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            <Doughnut data={statusData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Paid vs. Outstanding Balance by Loan</h3>
            <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
              Actual payments compared against total repayment due (principal + interest + charges)
            </p>
          </div>
        </div>
        <div style={{ height: 260 }}>
          {paidVsOutstanding.length > 0 ? (
            <Bar data={paidVsOutstandingData} options={barOptions} />
          ) : (
            <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
              No active loans available for comparison.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
