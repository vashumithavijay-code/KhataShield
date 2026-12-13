import './chartSetup';
import { Line } from 'react-chartjs-2';

const TICK_COLOR = '#94a3b8';
const GRID_COLOR = 'rgba(148, 163, 184, 0.1)';
const LEGEND_COLOR = '#cbd5e1';

export const DebtPlannerCharts = ({ comparison, selectedStrategy }) => {
  const avalancheTimeline = comparison?.avalanche?.monthlyTimeline || [];
  const snowballTimeline = comparison?.snowball?.monthlyTimeline || [];

  const maxLen = Math.max(avalancheTimeline.length, snowballTimeline.length);
  if (maxLen === 0) return null;

  const labelsSource =
    avalancheTimeline.length >= snowballTimeline.length
      ? avalancheTimeline
      : snowballTimeline;

  const data = {
    labels: labelsSource.map((item) => item.label),
    datasets: [
      {
        label: 'Debt Avalanche Remaining (₹)',
        data: labelsSource.map((_, idx) => avalancheTimeline[idx]?.remainingDebt ?? 0),
        borderColor: '#14b8a6',
        backgroundColor: 'rgba(20, 184, 166, 0.14)',
        fill: selectedStrategy === 'avalanche',
        tension: 0.3,
        pointRadius: 3,
      },
      {
        label: 'Debt Snowball Remaining (₹)',
        data: labelsSource.map((_, idx) => snowballTimeline[idx]?.remainingDebt ?? 0),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.12)',
        fill: selectedStrategy === 'snowball',
        borderDash: [5, 4],
        tension: 0.3,
        pointRadius: 3,
      },
    ],
  };

  const options = {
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

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Projected Debt-Free Payoff Trajectory</h3>
          <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
            Simulated remaining debt balance over time comparing Avalanche vs. Snowball strategies
          </p>
        </div>
      </div>
      <div style={{ height: 290 }}>
        <Line data={data} options={options} />
      </div>
    </div>
  );
};
