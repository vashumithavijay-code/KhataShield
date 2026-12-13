import './chartSetup';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { formatCurrency } from '../../utils/formatters';

const TICK_COLOR = '#94a3b8';
const GRID_COLOR = 'rgba(148, 163, 184, 0.1)';
const LEGEND_COLOR = '#cbd5e1';

const DOUGHNUT_PALETTE = ['#14b8a6', '#38bdf8', '#10b981', '#f59e0b', '#f97316', '#a855f7'];

export const AnalyticsCharts = ({ charts }) => {
  const borrowingTrends = charts?.borrowingTrends || [];
  const repaymentTrends = charts?.repaymentTrends || [];
  const outstandingDist = charts?.outstandingDistribution || [];
  const interestByLoan = (charts?.interestBurdenByLoan || []).slice(0, 8);
  const principalVsInterest = (charts?.principalVsInterest || []).slice(0, 8);
  const progressList = charts?.repaymentProgressList || [];

  // 1. Monthly Borrowing Trend – Line Chart
  const borrowingData = {
    labels: borrowingTrends.map((t) => t.label),
    datasets: [
      {
        label: 'Principal Borrowed (₹)',
        data: borrowingTrends.map((t) => t.principalBorrowed),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.16)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
      },
      {
        label: 'Total Repayment Due (₹)',
        data: borrowingTrends.map((t) => t.totalRepaymentDue),
        borderColor: '#14b8a6',
        backgroundColor: 'rgba(20, 184, 166, 0.08)',
        fill: false,
        tension: 0.35,
        pointRadius: 4,
      },
    ],
  };

  // 2. Monthly Repayment Trend – Bar Chart
  const repaymentData = {
    labels: repaymentTrends.map((t) => t.label),
    datasets: [
      {
        label: 'Amount Repaid (₹)',
        data: repaymentTrends.map((t) => t.amountPaid),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
    ],
  };

  // 3. Outstanding Debt Distribution – Doughnut Chart
  const outstandingData = {
    labels: outstandingDist.map((d) => d.lenderName),
    datasets: [
      {
        data: outstandingDist.map((d) => d.outstandingBalance),
        backgroundColor: outstandingDist.map(
          (_, idx) => DOUGHNUT_PALETTE[idx % DOUGHNUT_PALETTE.length]
        ),
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  // 4. Interest Burden by Loan – Horizontal Bar Chart
  const horizontalInterestData = {
    labels: interestByLoan.map((item) =>
      item.lenderName.length > 16 ? `${item.lenderName.slice(0, 15)}…` : item.lenderName
    ),
    datasets: [
      {
        label: 'Total Interest (₹)',
        data: interestByLoan.map((item) => item.totalInterest),
        backgroundColor: '#f59e0b',
        borderRadius: 6,
      },
      {
        label: 'Additional Fees (₹)',
        data: interestByLoan.map((item) => item.additionalCharges),
        backgroundColor: '#ef4444',
        borderRadius: 6,
      },
    ],
  };

  // 5. Principal vs Interest Comparison – Stacked Bar Chart
  const stackedComparisonData = {
    labels: principalVsInterest.map((item) =>
      item.lenderName.length > 15 ? `${item.lenderName.slice(0, 14)}…` : item.lenderName
    ),
    datasets: [
      {
        label: 'Principal (₹)',
        data: principalVsInterest.map((item) => item.principalAmount),
        backgroundColor: '#38bdf8',
        borderRadius: 6,
      },
      {
        label: 'Interest + Fees (₹)',
        data: principalVsInterest.map(
          (item) => item.totalInterest + item.additionalCharges
        ),
        backgroundColor: '#14b8a6',
        borderRadius: 6,
      },
    ],
  };

  const commonAxisOptions = {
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

  const horizontalOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, usePointStyle: true, color: LEGEND_COLOR },
      },
    },
    scales: {
      x: {
        stacked: true,
        beginAtZero: true,
        grid: { color: GRID_COLOR },
        ticks: {
          color: TICK_COLOR,
          callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`,
        },
      },
      y: { stacked: true, grid: { display: false }, ticks: { color: TICK_COLOR } },
    },
  };

  const stackedBarOptions = {
    ...commonAxisOptions,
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
      {/* Row 1: Borrowing & Repayment Trends */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Monthly Borrowing Trend</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Principal borrowed and total obligation by origination month
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {borrowingTrends.length > 0 ? (
              <Line data={borrowingData} options={commonAxisOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No borrowing activity in the selected date range.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Monthly Repayment Trend</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Actual payments recorded per month
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {repaymentTrends.length > 0 ? (
              <Bar data={repaymentData} options={commonAxisOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No recorded repayments in the selected date range.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Outstanding Distribution & Interest Burden Horizontal Bar */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Outstanding Debt Distribution</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Share of remaining balance across active lenders
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {outstandingDist.length > 0 ? (
              <Doughnut data={outstandingData} options={doughnutOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No outstanding debt in the selected range.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Interest Burden by Loan</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Interest and fee cost ranked across loans
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {interestByLoan.length > 0 ? (
              <Bar data={horizontalInterestData} options={horizontalOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No loan interest data available.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Principal vs Interest Stacked Bar & Loan Repayment Progress */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Principal vs. Interest Comparison</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Stacked breakdown of borrowed principal vs. borrowing cost
              </p>
            </div>
          </div>
          <div style={{ height: 260 }}>
            {principalVsInterest.length > 0 ? (
              <Bar data={stackedComparisonData} options={stackedBarOptions} />
            ) : (
              <div className="text-muted text-sm" style={{ paddingTop: '5.5rem', textAlign: 'center' }}>
                No loans available in the selected range.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Loan Repayment Progress</h3>
              <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                Actual repayment completion across each loan
              </p>
            </div>
          </div>

          {progressList.length === 0 ? (
            <div className="text-muted text-sm" style={{ paddingTop: '4rem', textAlign: 'center' }}>
              No loans available in the selected range.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: 260, overflowY: 'auto' }}>
              {progressList.map((item) => (
                <div key={item.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.25rem' }}>
                    <span className="fw-600 text-secondary">{item.lenderName}</span>
                    <span className="text-muted">
                      {formatCurrency(item.totalPaid)} / {formatCurrency(item.totalRepaymentDue)} ({item.progressPercentage}%)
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
                        width: `${Math.min(100, item.progressPercentage)}%`,
                        height: '100%',
                        background: item.isCompleted
                          ? '#10b981'
                          : 'linear-gradient(90deg, var(--teal-500), var(--emerald-500))',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
