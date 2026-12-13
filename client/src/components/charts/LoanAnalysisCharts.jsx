import './chartSetup';
import { Bar, Doughnut } from 'react-chartjs-2';

const TICK_COLOR = '#94a3b8';
const GRID_COLOR = 'rgba(148, 163, 184, 0.1)';
const LEGEND_COLOR = '#cbd5e1';

export const LoanAnalysisCharts = ({ calculation }) => {
  if (!calculation) return null;

  const costData = {
    labels: ['Principal', 'Total Interest', 'Additional Charges'],
    datasets: [
      {
        data: [
          calculation.principalAmount,
          calculation.totalInterest,
          calculation.additionalCharges,
        ],
        backgroundColor: ['#38bdf8', '#14b8a6', '#f59e0b'],
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  const costOptions = {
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

  const scheduleData = {
    labels: ['Daily Equivalent', 'Weekly Equivalent', 'Monthly Equivalent'],
    datasets: [
      {
        label: 'Repayment Amount (₹)',
        data: [
          calculation.repaymentBreakdown?.daily || 0,
          calculation.repaymentBreakdown?.weekly || 0,
          calculation.repaymentBreakdown?.monthly || 0,
        ],
        backgroundColor: ['#2dd4bf', '#14b8a6', '#10b981'],
        borderRadius: 6,
      },
    ],
  };

  const scheduleOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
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

  return (
    <div className="two-col-grid">
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Total Repayment Composition</h3>
        </div>
        <div style={{ height: 250 }}>
          <Doughnut data={costData} options={costOptions} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Repayment Burden Comparison</h3>
        </div>
        <div style={{ height: 250 }}>
          <Bar data={scheduleData} options={scheduleOptions} />
        </div>
      </div>
    </div>
  );
};
