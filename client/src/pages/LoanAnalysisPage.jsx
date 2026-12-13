import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  IndianRupee,
  Percent,
  PlusCircle,
  Receipt,
  Trash2,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StatCard } from '../components/StatCard';
import { RiskMeterCard } from '../components/RiskMeterCard';
import { LoanAnalysisCharts } from '../components/charts/LoanAnalysisCharts';
import { LoadingState } from '../components/LoadingState';
import { ErrorBanner } from '../components/ErrorBanner';
import { ConfirmModal } from '../components/ConfirmModal';
import { PaymentFormModal } from '../components/PaymentFormModal';
import { getLoanAnalysis } from '../services/analysisService';
import { deleteLoan } from '../services/loanService';
import { deleteRepayment, recordRepayment } from '../services/repaymentService';
import { downloadReportFile } from '../services/reportService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import {
  formatCurrency,
  formatDate,
  formatFrequency,
  formatMethod,
  formatPercent,
  formatStatus,
  formatTermsClarity,
  getPaymentStatusBadgeClass,
  getStatusBadgeClass,
} from '../utils/formatters';

export const LoanAnalysisPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [recordingPayment, setRecordingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  const [repaymentToDelete, setRepaymentToDelete] = useState(null);
  const [deletingRepayment, setDeletingRepayment] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const loadAnalysis = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getLoanAnalysis(id);
      setAnalysis(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load loan analysis.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  const handleDeleteLoan = async () => {
    setDeleting(true);
    try {
      await deleteLoan(id);
      showToast('Loan deleted successfully.', 'success');
      navigate('/loans');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete loan.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleRecordPayment = async (payload) => {
    setRecordingPayment(true);
    setPaymentError('');
    try {
      const res = await recordRepayment(id, payload);
      showToast(res.message || 'Repayment recorded successfully.', 'success');
      setPaymentModalOpen(false);
      loadAnalysis();
    } catch (err) {
      setPaymentError(getApiErrorMessage(err, 'Failed to record repayment.'));
    } finally {
      setRecordingPayment(false);
    }
  };

  const handleDeleteRepayment = async () => {
    if (!repaymentToDelete) return;
    setDeletingRepayment(true);
    try {
      await deleteRepayment(repaymentToDelete._id);
      showToast('Repayment removed and balance recalculated.', 'success');
      setRepaymentToDelete(null);
      loadAnalysis();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete repayment.'), 'error');
    } finally {
      setDeletingRepayment(false);
    }
  };

  const loan = analysis?.loan;
  const calc = analysis?.calculation;
  const risk = analysis?.riskAssessment;
  const repSummary = analysis?.repaymentSummary;
  const scheduleSummary = analysis?.scheduleSummary;
  const schedule = analysis?.schedule || [];
  const repayments = analysis?.repayments || [];

  return (
    <DashboardLayout
      title={loan ? `Loan Analysis: ${loan.lenderName}` : 'Loan Analysis'}
      subtitle="Cost breakdown, effective annual rate, repayment progress, schedule, and risk explanation"
    >
      {loading ? (
        <LoadingState message="Running detailed financial, schedule, and risk analysis..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadAnalysis} />
      ) : !analysis ? null : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Action Header */}
          <div
            className="card"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link to="/loans" className="btn btn-outline btn-sm">
                <ArrowLeft size={15} />
                <span>Back to Loans</span>
              </Link>
              <span className={`badge ${getStatusBadgeClass(loan.repaymentStatus)}`}>
                {formatStatus(loan.repaymentStatus)}
              </span>
              <span className="text-sm text-muted">
                Recorded {formatDate(loan.loanDate)} • {formatMethod(loan.interestMethod)}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {repSummary && !repSummary.isFullyPaid && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setPaymentError('');
                    setPaymentModalOpen(true);
                  }}
                >
                  <PlusCircle size={15} />
                  <span>Record Payment</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={downloadingPdf}
                onClick={async () => {
                  setDownloadingPdf(true);
                  try {
                    const { fileName } = await downloadReportFile({
                      reportType: 'loan_statement',
                      loanId: id,
                    });
                    showToast(`Downloaded ${fileName}`, 'success');
                  } catch (err) {
                    showToast(err?.message || 'Unable to export PDF statement.', 'error');
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
              >
                <Download size={15} />
                <span>{downloadingPdf ? 'Generating PDF...' : 'PDF Statement'}</span>
              </button>
              <Link to={`/loans/${id}/edit`} className="btn btn-outline btn-sm">
                <Edit3 size={15} />
                <span>Edit Loan</span>
              </Link>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Key Cost KPIs */}
          <div className="kpi-grid">
            <StatCard
              label="Principal Borrowed"
              value={formatCurrency(calc.principalAmount)}
              subtext={`Duration: ${loan.loanDurationValue} ${loan.loanDurationUnit}`}
              icon={IndianRupee}
              tone="navy"
            />
            <StatCard
              label="Total Interest"
              value={formatCurrency(calc.totalInterest)}
              subtext={`Additional fees: ${formatCurrency(calc.additionalCharges)}`}
              icon={Percent}
              tone="amber"
            />
            <StatCard
              label="Total Repayment Due"
              value={formatCurrency(calc.totalRepayment)}
              subtext={`${calc.installmentCount} ${formatFrequency(loan.repaymentFrequency)} installment(s)`}
              icon={Wallet}
              tone="teal"
            />
            <StatCard
              label="All-In Effective Annual Rate"
              value={formatPercent(calc.allInEffectiveAnnualRate)}
              subtext={`Nominal: ${formatPercent(calc.nominalAnnualRate)} • Pure EAR: ${formatPercent(calc.effectiveAnnualRate)}`}
              icon={Calendar}
              tone={calc.allInEffectiveAnnualRate >= 36 ? 'red' : 'emerald'}
            />
          </div>

          {/* Repayment Progress & Outstanding Balance */}
          {repSummary && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="card-header" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
                <div>
                  <h3 className="card-title">Repayment Progress &amp; Outstanding Balance</h3>
                  <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                    Remaining balance is computed from total repayment due (principal + interest + fees) minus actual payments
                  </p>
                </div>
                {!repSummary.isFullyPaid ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setPaymentError('');
                      setPaymentModalOpen(true);
                    }}
                  >
                    <PlusCircle size={15} />
                    <span>Record Payment</span>
                  </button>
                ) : (
                  <span className="badge badge-low">
                    <CheckCircle2 size={14} />
                    <span>Fully Repaid (100%)</span>
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '0.75rem',
                }}
              >
                <div className="surface-tile">
                  <div className="text-xs text-muted">Original Principal</div>
                  <div className="fw-700">{formatCurrency(repSummary.originalPrincipal)}</div>
                </div>
                <div className="surface-tile">
                  <div className="text-xs text-muted">Total Amount Due</div>
                  <div className="fw-700">{formatCurrency(repSummary.totalRepaymentDue)}</div>
                </div>
                <div
                  className="surface-tile"
                  style={{ backgroundColor: 'var(--emerald-glow)', borderColor: 'rgba(16,185,129,0.28)' }}
                >
                  <div className="text-xs" style={{ color: 'var(--emerald-400)' }}>Total Paid</div>
                  <div className="fw-700" style={{ color: 'var(--emerald-400)' }}>
                    {formatCurrency(repSummary.totalPaid)}
                  </div>
                </div>
                <div
                  className="surface-tile"
                  style={{ backgroundColor: 'var(--teal-glow)', borderColor: 'rgba(20,184,166,0.28)' }}
                >
                  <div className="text-xs" style={{ color: 'var(--teal-400)' }}>Remaining Balance</div>
                  <div className="fw-700" style={{ color: 'var(--teal-400)' }}>
                    {formatCurrency(repSummary.remainingBalance)}
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span className="text-secondary fw-600">
                    Repayment Progress ({repSummary.paymentCount} payment(s) logged)
                  </span>
                  <span className="fw-700" style={{ color: 'var(--teal-400)' }}>
                    {repSummary.progressPercentage}%
                  </span>
                </div>
                <div
                  style={{
                    height: 10,
                    borderRadius: '999px',
                    backgroundColor: 'rgba(148, 163, 184, 0.16)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, repSummary.progressPercentage)}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, var(--teal-500), var(--emerald-500))',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Repayment Schedule Breakdown & Loan Terms */}
          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Repayment Burden Breakdown</h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                <div className="surface-tile">
                  <div className="text-xs text-muted">Daily Equivalent</div>
                  <div className="fw-700" style={{ fontSize: '1.05rem', marginTop: '0.2rem' }}>
                    {formatCurrency(calc.repaymentBreakdown?.daily)}
                  </div>
                </div>
                <div className="surface-tile">
                  <div className="text-xs text-muted">Weekly Equivalent</div>
                  <div className="fw-700" style={{ fontSize: '1.05rem', marginTop: '0.2rem' }}>
                    {formatCurrency(calc.repaymentBreakdown?.weekly)}
                  </div>
                </div>
                <div className="surface-tile">
                  <div className="text-xs text-muted">Monthly Equivalent</div>
                  <div className="fw-700" style={{ fontSize: '1.05rem', marginTop: '0.2rem' }}>
                    {formatCurrency(calc.repaymentBreakdown?.monthly)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: '1rem',
                  paddingTop: '0.9rem',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-muted">Scheduled Installment ({formatFrequency(loan.repaymentFrequency)})</span>
                  <span className="fw-600">{formatCurrency(calc.calculatedInstallmentAmount)}</span>
                </div>
                {calc.enteredRepaymentAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="text-muted">Lender Demanded Installment</span>
                    <span className="fw-600">
                      {formatCurrency(calc.enteredRepaymentAmount)} (Total: {formatCurrency(calc.enteredTotalScheduled)})
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-muted">Terms Documentation</span>
                  <span className="fw-600">{formatTermsClarity(loan.termsClarity)}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Calculation Assumptions</h3>
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
                {(calc.assumptions || []).map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '0.45rem' }}>
                    {item}
                  </li>
                ))}
              </ul>
              {loan.description && (
                <div className="surface-tile" style={{ marginTop: '0.9rem', fontSize: '0.85rem' }}>
                  <span className="fw-600">Loan Notes: </span>
                  <span className="text-muted">{loan.description}</span>
                </div>
              )}
            </div>
          </div>

          {/* Repayment Schedule Table */}
          <div className="card">
            <div className="card-header" style={{ flexWrap: 'wrap' }}>
              <div>
                <h3 className="card-title">Repayment Schedule</h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Scheduled installments vs. actual recorded payments allocated chronologically
                </p>
              </div>
              {scheduleSummary && (
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-low">Paid: {scheduleSummary.paidCount}</span>
                  <span className="badge badge-moderate">Partial: {scheduleSummary.partiallyPaidCount}</span>
                  <span className="badge badge-active">Pending: {scheduleSummary.pendingCount}</span>
                  <span className="badge badge-critical">Overdue: {scheduleSummary.overdueCount}</span>
                </div>
              )}
            </div>

            <div className="table-wrapper" style={{ maxHeight: '380px', overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Due Date</th>
                    <th>Expected Payment</th>
                    <th>Amount Paid</th>
                    <th>Remaining</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map((row) => (
                    <tr key={row.installmentNumber}>
                      <td className="fw-600">#{row.installmentNumber}</td>
                      <td>{formatDate(row.dueDate)}</td>
                      <td>{formatCurrency(row.expectedPayment)}</td>
                      <td style={{ color: row.amountPaid > 0 ? 'var(--emerald-400)' : 'var(--text-muted)' }}>
                        {formatCurrency(row.amountPaid)}
                      </td>
                      <td className="fw-600">{formatCurrency(row.remainingAmount)}</td>
                      <td>
                        <span className={`badge ${getPaymentStatusBadgeClass(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recorded Repayment History Table */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Receipt size={18} color="var(--teal-400)" />
                  <span>Recorded Repayment History</span>
                </h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Actual payments recorded against this loan (original loan terms remain unchanged)
                </p>
              </div>
            </div>

            {repayments.length === 0 ? (
              <p className="text-muted text-sm" style={{ margin: 0 }}>
                No payments recorded for this loan yet. Click &ldquo;Record Payment&rdquo; above to log a full or partial payment.
              </p>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Payment Date</th>
                      <th>Amount Paid</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Notes</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repayments.map((rep) => (
                      <tr key={rep._id}>
                        <td>{formatDate(rep.paymentDate)}</td>
                        <td className="fw-700" style={{ color: 'var(--emerald-400)' }}>
                          {formatCurrency(rep.amount)}
                        </td>
                        <td>{rep.paymentMethod}</td>
                        <td className="text-muted">{rep.transactionReference || '—'}</td>
                        <td className="text-muted">{rep.notes || '—'}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: 'var(--red-400)' }}
                            onClick={() => setRepaymentToDelete(rep)}
                            title="Delete repayment"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Charts */}
          <LoanAnalysisCharts calculation={calc} />

          {/* Risk Assessment */}
          <RiskMeterCard riskAssessment={risk} />
        </div>
      )}

      <PaymentFormModal
        open={paymentModalOpen}
        loanName={loan?.lenderName}
        totalDue={repSummary?.totalRepaymentDue || 0}
        totalPaid={repSummary?.totalPaid || 0}
        remainingBalance={repSummary?.remainingBalance || 0}
        suggestedInstallment={calc?.calculatedInstallmentAmount || 0}
        loading={recordingPayment}
        serverError={paymentError}
        onSubmit={handleRecordPayment}
        onClose={() => setPaymentModalOpen(false)}
      />

      <ConfirmModal
        open={deleteOpen}
        title="Delete Loan Record"
        message={`Are you sure you want to delete the loan from "${loan?.lenderName}" and its repayment history?`}
        loading={deleting}
        onConfirm={handleDeleteLoan}
        onCancel={() => setDeleteOpen(false)}
      />

      <ConfirmModal
        open={Boolean(repaymentToDelete)}
        title="Delete Repayment Record"
        message={`Remove the ${formatCurrency(repaymentToDelete?.amount)} payment on ${formatDate(repaymentToDelete?.paymentDate)}? This will update your remaining balance.`}
        loading={deletingRepayment}
        onConfirm={handleDeleteRepayment}
        onCancel={() => setRepaymentToDelete(null)}
      />
    </DashboardLayout>
  );
};
