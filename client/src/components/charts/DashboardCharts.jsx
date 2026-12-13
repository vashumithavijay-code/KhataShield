import './chartSetup';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

const TICK_COLOR = '#94a3b8';
const GRID_COLOR = 'rgba(148, 163, 184, 0.1)';
const LEGEND_COLOR = '#cbd5e1';

export const DashboardCharts = ({ charts, analytics }) => {
  const riskDistribution = charts?.riskDistribution || {
    Low: 0,
    Moderate: 0,
    High: 0,
    Critical: 0,
  };

  const trends = analytics?.repaymentTrends || [];
  const borrowedVsOutstanding = analytics?.borrowedVsOutstanding || [];
  const monthlySeries = analytics?.monthlyRepaymentSeries || [];

  // 1. Loan Repayment Trends (Line Chart)
  const trendData = {
    labels: trends.map((t) => t.label),
    datasets: [
      {
        label: 'Total Repayment (₹)',
        data: trends.map((t) => t.repayment),
        borderColor: '#14b8a6',
        backgroundColor: 'rgba(20, 184, 166, 0.16)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: '#2dd4bf',
      },
      {
        label: 'Principal Borrowed (₹)',
        data: trends.map((t) => t.principal),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.08)',
        fill: false,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: '#38bdf8',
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

  // 2. Borrowed vs Outstanding Amount (Grouped Bar Chart)
  const borrowedOutstandingData = {
    labels: borrowedVsOutstanding.map((item) =>
      item.lenderName.length > 15 ? `${item.lenderName.slice(0, 14)}…` : item.lenderName
    ),
    datasets: [
      {
        label: 'Borrowed Principal (₹)',
        data: borrowedVsOutstanding.map((item) => item.borrowed),
        backgroundColor: '#38bdf8',
        borderRadius: 6,
      },
      {
        label: 'Outstanding Repayment (₹)',
        data: borrowedVsOutstanding.map((item) => item.outstanding),
        backgroundColor: '#14b8a6',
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

  // 3. Loan Risk Distribution (Doughnut Chart)
  const doughnutData = {
    labels: ['Low Risk', 'Moderate Risk', 'High Risk', 'Critical Risk'],
    datasets: [
      {
        data: [
          riskDistribution.Low || 0,
          riskDistribution.Moderate || 0,
          riskDistribution.High || 0,
          riskDistribution.Critical || 0,
        ],
        backgroundColor: ['#10b981', '#f59e0b', '#f97316', '#ef4444'],
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, usePointStyle: true, color: LEGEND_COLOR },
      },
    },
  };

  // 4. Monthly Repayment Analysis (Bar Chart)
  const monthlyData = {
    labels: monthlySeries.map((item) =>
      item.lenderName.length > 15 ? `${item.lenderName.slice(0, 14)}…` : item.lenderName
    ),
    datasets: [
      {
        label: 'Monthly Equivalent Load (₹)',
        data: monthlySeries.map((item) => item.monthlyEquivalent),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Loan Repayment Trends</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Principal vs. total repayment obligation across loan origination months
              </p>
            </div>
          </div>
          <div style={{ height: 270 }}>
            {trends.length > 0 ? (
              <Line data={trendData} options={trendOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '6rem', textAlign: 'center' }}>
                Add loans to view repayment trends.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Loan Risk Distribution</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Portfolio breakdown by risk severity
              </p>
            </div>
          </div>
          <div style={{ height: 270 }}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Borrowed vs. Outstanding Amount</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Original principal compared against remaining total repayment
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {borrowedVsOutstanding.length > 0 ? (
              <Bar data={borrowedOutstandingData} options={barOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No loans available for comparison.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Monthly Repayment Analysis</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Normalized monthly repayment burden for active &amp; overdue loans
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {monthlySeries.length > 0 ? (
              <Bar data={monthlyData} options={barOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No active monthly repayment obligations.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
