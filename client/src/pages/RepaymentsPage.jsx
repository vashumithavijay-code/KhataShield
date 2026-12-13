import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  PlusCircle,
  Receipt,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatCard } from '../components/StatCard';
import { RepaymentCharts } from '../components/charts/RepaymentCharts';
import { PaymentFormModal } from '../components/PaymentFormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { getLoans } from '../services/loanService';
import {
  deleteRepayment,
  getAllRepayments,
  recordRepayment,
} from '../services/repaymentService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import {
  formatCurrency,
  formatDate,
  getPaymentStatusBadgeClass,
} from '../utils/formatters';

export const RepaymentsPage = () => {
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', loanId: '', paymentMethod: '' });

  // Quick record payment selector
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState('');

  const [repaymentToDelete, setRepaymentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRepaymentData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, loansRes] = await Promise.all([
        getAllRepayments(filters),
        getLoans({ limit: 100 }),
      ]);
      setData(repRes.data);
      const fetchedLoans = loansRes.data.loans || [];
      setLoans(fetchedLoans);

      const payableLoans = fetchedLoans.filter(
        (l) => (l.repaymentSummary?.remainingBalance ?? l.calculation?.totalRepayment ?? 0) > 0.01
      );
      setSelectedLoanId((prev) => {
        if (prev && payableLoans.some((l) => l._id === prev)) return prev;
        return payableLoans[0]?._id || '';
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load repayment overview.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadRepaymentData();
  }, [loadRepaymentData]);

  const payableLoans = loans.filter(
    (l) => (l.repaymentSummary?.remainingBalance ?? l.calculation?.totalRepayment ?? 0) > 0.01
  );
  const selectedLoan = loans.find((l) => l._id === selectedLoanId);

  const handleRecordPayment = async (payload) => {
    if (!selectedLoanId) return;
    setRecording(true);
    setRecordError('');
    try {
      const res = await recordRepayment(selectedLoanId, payload);
      showToast(res.message || 'Repayment recorded successfully.', 'success');
      setPaymentModalOpen(false);
      loadRepaymentData();
    } catch (err) {
      setRecordError(getApiErrorMessage(err, 'Unable to record repayment.'));
    } finally {
      setRecording(false);
    }
  };

  const handleDeleteRepayment = async () => {
    if (!repaymentToDelete) return;
    setDeleting(true);
    try {
      await deleteRepayment(repaymentToDelete._id);
      showToast('Repayment removed and loan balance updated.', 'success');
      setRepaymentToDelete(null);
      loadRepaymentData();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete repayment.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const overview = data?.overview;
  const repayments = data?.repayments || [];
  const upcomingInstallments = data?.upcomingInstallments || [];
  const overdueInstallments = data?.overdueInstallments || [];

  return (
    <DashboardLayout
      title="Repayment Management"
      subtitle="Track actual payments, remaining balances, scheduled installments, and payment trends"
    >
      {loading ? (
        <LoadingState message="Loading repayment ledger and schedules..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadRepaymentData} />
      ) : loans.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No Loans Found"
          description="Record a loan first to generate its repayment schedule and start logging payments."
          action={
            <Link to="/loans/new" className="btn btn-primary">
              <PlusCircle size={17} />
              <span>Add Your First Loan</span>
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Quick Payment Recording Bar */}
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
              <div className="fw-700" style={{ fontSize: '0.96rem' }}>
                Record a Loan Repayment
              </div>
              <div className="text-xs text-muted">
                Overall portfolio progress: {overview?.overallProgressPercentage || 0}% repaid
              </div>
            </div>

            {payableLoans.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
                <select
                  aria-label="Select loan to pay"
                  className="form-select"
                  style={{ width: 'auto', minWidth: '220px' }}
                  value={selectedLoanId}
                  onChange={(e) => setSelectedLoanId(e.target.value)}
                >
                  {payableLoans.map((loan) => (
                    <option key={loan._id} value={loan._id}>
                      {loan.lenderName} — Bal: {formatCurrency(loan.repaymentSummary?.remainingBalance)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setRecordError('');
                    setPaymentModalOpen(true);
                  }}
                >
                  <PlusCircle size={15} />
                  <span>Record Payment</span>
                </button>
              </div>
            ) : (
              <span className="badge badge-low">
                <CheckCircle2 size={14} />
                <span>All recorded loans are fully paid</span>
              </span>
            )}
          </div>

          {/* Repayment Overview KPI Cards */}
          <div className="kpi-grid-5">
            <StatCard
              label="Total Amount Due"
              value={formatCurrency(overview?.totalAmountDue)}
              subtext="Principal + interest + fees"
              icon={Wallet}
              tone="navy"
            />
            <StatCard
              label="Total Amount Paid"
              value={formatCurrency(overview?.totalAmountPaid)}
              subtext={`${overview?.overallProgressPercentage || 0}% repaid`}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Outstanding Balance"
              value={formatCurrency(overview?.outstandingBalance)}
              subtext="Remaining across all loans"
              icon={IndianRupee}
              tone="teal"
            />
            <StatCard
              label="Upcoming Payments"
              value={overview?.upcomingPaymentsCount || 0}
              subtext="Pending / partial installments"
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label="Overdue Payments"
              value={overview?.overduePaymentsCount || 0}
              subtext="Past-due unpaid installments"
              icon={AlertTriangle}
              tone={(overview?.overduePaymentsCount || 0) > 0 ? 'red' : 'emerald'}
            />
          </div>

          {/* Repayment Analytics Charts */}
          <RepaymentCharts charts={data?.charts} />

          {/* Overdue & Upcoming Schedule Highlights */}
          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertTriangle size={17} color="var(--red-400)" />
                  <span>Overdue Schedule Items</span>
                </h3>
              </div>
              {overdueInstallments.length === 0 ? (
                <div className="alert alert-success">
                  <CheckCircle2 size={16} />
                  <span>No overdue scheduled installments.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {overdueInstallments.map((row) => (
                    <div
                      key={`${row.loanId}-${row.installmentNumber}`}
                      className="surface-tile"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        borderColor: 'rgba(239, 68, 68, 0.25)',
                      }}
                    >
                      <div>
                        <div className="fw-600 text-sm">
                          {row.lenderName} • Installment #{row.installmentNumber}
                        </div>
                        <div className="text-xs text-muted">
                          Due {formatDate(row.dueDate)} • Remaining {formatCurrency(row.remainingAmount)}
                        </div>
                      </div>
                      <Link to={`/loans/${row.loanId}/analysis`} className="btn btn-outline btn-sm">
                        Pay / View
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={17} color="var(--teal-400)" />
                  <span>Upcoming Scheduled Payments</span>
                </h3>
              </div>
              {upcomingInstallments.length === 0 ? (
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  No upcoming pending installments.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {upcomingInstallments.map((row) => (
                    <div
                      key={`${row.loanId}-${row.installmentNumber}`}
                      className="surface-tile"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <span className="fw-600 text-sm">
                            {row.lenderName} • #{row.installmentNumber}
                          </span>
                          <span className={`badge ${getPaymentStatusBadgeClass(row.status)}`}>
                            {row.status}
                          </span>
                        </div>
                        <div className="text-xs text-muted">
                          Due {formatDate(row.dueDate)} • Remaining {formatCurrency(row.remainingAmount)}
                        </div>
                      </div>
                      <Link to={`/loans/${row.loanId}/analysis`} className="btn btn-outline btn-sm">
                        View
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Repayment History Table */}
          <div className="card">
            <div className="card-header" style={{ flexWrap: 'wrap' }}>
              <div>
                <h3 className="card-title">Recorded Repayment History</h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Actual payments persisted in MongoDB Atlas
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFilters((prev) => ({ ...prev, search: searchInput.trim() }));
                }}
                style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}
              >
                <input
                  type="text"
                  className="form-input"
                  style={{ width: '190px', padding: '0.42rem 0.7rem' }}
                  placeholder="Search lender or ref..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: '0.42rem 0.7rem' }}
                  value={filters.paymentMethod}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, paymentMethod: e.target.value }))
                  }
                >
                  <option value="">All Methods</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Other">Other</option>
                </select>
                <button type="submit" className="btn btn-navy btn-sm" aria-label="Search repayments">
                  <Search size={15} />
                </button>
              </form>
            </div>

            {repayments.length === 0 ? (
              <p className="text-muted text-sm" style={{ margin: '0.5rem 0' }}>
                No recorded repayments match your filter yet. Click &ldquo;Record Payment&rdquo; above to log your first payment.
              </p>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Payment Date</th>
                      <th>Loan / Lender</th>
                      <th>Amount Paid</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repayments.map((rep) => (
                      <tr key={rep._id}>
                        <td>{formatDate(rep.paymentDate)}</td>
                        <td className="fw-600" style={{ color: 'var(--text-primary)' }}>
                          {rep.loan?.lenderName || 'Loan'}
                        </td>
                        <td className="fw-700" style={{ color: 'var(--emerald-400)' }}>
                          {formatCurrency(rep.amount)}
                        </td>
                        <td>{rep.paymentMethod}</td>
                        <td className="text-muted">{rep.transactionReference || '—'}</td>
                        <td className="text-muted">{rep.notes || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {rep.loan?._id && (
                              <Link
                                to={`/loans/${rep.loan._id}/analysis`}
                                className="btn btn-outline btn-sm"
                              >
                                Loan
                              </Link>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ color: 'var(--red-400)' }}
                              onClick={() => setRepaymentToDelete(rep)}
                              title="Delete repayment"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <PaymentFormModal
        open={paymentModalOpen}
        loanName={selectedLoan?.lenderName}
        totalDue={
          selectedLoan?.repaymentSummary?.totalRepaymentDue ??
          selectedLoan?.calculation?.totalRepayment ??
          0
        }
        totalPaid={selectedLoan?.repaymentSummary?.totalPaid ?? 0}
        remainingBalance={
          selectedLoan?.repaymentSummary?.remainingBalance ??
          selectedLoan?.calculation?.totalRepayment ??
          0
        }
        suggestedInstallment={selectedLoan?.calculation?.calculatedInstallmentAmount ?? 0}
        loading={recording}
        serverError={recordError}
        onSubmit={handleRecordPayment}
        onClose={() => setPaymentModalOpen(false)}
      />

      <ConfirmModal
        open={Boolean(repaymentToDelete)}
        title="Delete Repayment Record"
        message={`Remove the ${formatCurrency(repaymentToDelete?.amount)} payment recorded on ${formatDate(repaymentToDelete?.paymentDate)}? This will recalculate the loan's remaining balance.`}
        loading={deleting}
        onConfirm={handleDeleteRepayment}
        onCancel={() => setRepaymentToDelete(null)}
      />
    </DashboardLayout>
  );
};
