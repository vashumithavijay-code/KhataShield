import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  HeartPulse,
  History,
  Receipt,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { getLoans } from '../services/loanService';
import {
  deleteReportHistoryItem,
  downloadReportFile,
  getReportHistory,
} from '../services/reportService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { formatDate, formatRelativeTime } from '../utils/formatters';

const REPORT_CARDS = [
  {
    type: 'complete_financial',
    title: 'Complete Financial Report',
    description:
      'Executive summary combining loans, repayments, Financial Health Score, Debt-Free estimate, and analytics.',
    format: 'PDF',
    icon: ShieldCheck,
    usesRange: true,
    usesLoan: false,
  },
  {
    type: 'loan_statement',
    title: 'Individual Loan Statement',
    description:
      'Detailed statement for a selected loan including principal, effective rate, schedule, and payment history.',
    format: 'PDF',
    icon: FileText,
    usesRange: false,
    usesLoan: true,
  },
  {
    type: 'repayment_history',
    title: 'Repayment History Report',
    description:
      'Installment status summary (Paid, Partial, Pending, Overdue) and paginated payment ledger.',
    format: 'PDF',
    icon: Receipt,
    usesRange: true,
    usesLoan: true,
    loanOptional: true,
  },
  {
    type: 'financial_health',
    title: 'Financial Health Report',
    description:
      'Health score out of 100, Debt-to-Income ratio, debt overview, recommendations, and educational disclaimer.',
    format: 'PDF',
    icon: HeartPulse,
    usesRange: false,
    usesLoan: false,
  },
  {
    type: 'analytics',
    title: 'Analytics Report',
    description:
      'Monthly borrowing and repayment trends, debt distribution charts, loan comparisons, and insights.',
    format: 'PDF',
    icon: BarChart3,
    usesRange: true,
    usesLoan: false,
  },
  {
    type: 'complete_excel',
    title: 'Complete Excel Workbook',
    description:
      'Formatted 4-sheet workbook (Loan Summary, Repayment History, Installment Schedule, Financial Overview).',
    format: 'Excel',
    icon: FileSpreadsheet,
    usesRange: true,
    usesLoan: false,
  },
];

const REPORT_TYPE_LABELS = {
  complete_financial: 'Complete Financial Report',
  loan_statement: 'Loan Statement',
  repayment_history: 'Repayment History',
  financial_health: 'Financial Health',
  analytics: 'Analytics Report',
  complete_excel: 'Complete Excel Workbook',
};

export const ReportsPage = () => {
  const { showToast } = useToast();

  const [loans, setLoans] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Custom report builder state
  const [reportType, setReportType] = useState('complete_financial');
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [format, setFormat] = useState('PDF');

  const [generatingKey, setGeneratingKey] = useState('');
  const [generationError, setGenerationError] = useState('');

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [loansRes, histRes] = await Promise.all([
        getLoans({ limit: 100 }),
        getReportHistory(),
      ]);
      const fetchedLoans = loansRes.data?.loans || [];
      setLoans(fetchedLoans);
      setHistory(histRes.data?.history || []);
      setSelectedLoanId((prev) => {
        if (prev && fetchedLoans.some((l) => l._id === prev)) return prev;
        return fetchedLoans[0]?._id || '';
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load reports data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const refreshHistory = async () => {
    try {
      const res = await getReportHistory();
      setHistory(res.data?.history || []);
    } catch {
      // Keep current list if background refresh fails
    }
  };

  const handleDownload = async ({
    type,
    loanId = '',
    range = 'all',
    exportFormat = 'PDF',
    key,
  }) => {
    setGenerationError('');

    if (type === 'loan_statement' && !loanId) {
      setGenerationError('Please select a loan before generating an Individual Loan Statement.');
      return;
    }

    setGeneratingKey(key);
    try {
      const { fileName } = await downloadReportFile({
        reportType: type,
        loanId,
        range,
        format: exportFormat,
      });
      showToast(`Downloaded ${fileName}`, 'success');
      await refreshHistory();
    } catch (err) {
      setGenerationError(err?.message || 'Report generation failed.');
    } finally {
      setGeneratingKey('');
    }
  };

  const handleBuilderSubmit = (e) => {
    e.preventDefault();
    const resolvedLoanId =
      reportType === 'loan_statement' || reportType === 'repayment_history'
        ? selectedLoanId
        : '';

    handleDownload({
      type: reportType,
      loanId: resolvedLoanId,
      range: dateRange,
      exportFormat: reportType === 'complete_excel' ? 'Excel' : format,
      key: 'builder',
    });
  };

  const handleDeleteHistory = async (id) => {
    try {
      await deleteReportHistoryItem(id);
      setHistory((prev) => prev.filter((item) => item._id !== id));
      showToast('Report history item removed.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to delete report record.'), 'error');
    }
  };

  const handleReportTypeChange = (nextType) => {
    setReportType(nextType);
    if (nextType === 'complete_excel') {
      setFormat('Excel');
    } else if (nextType !== 'complete_financial') {
      setFormat('PDF');
    }
  };

  return (
    <DashboardLayout
      title="Financial Reports & Exports"
      subtitle="Generate branded PDF statements, analytical reports, and formatted Excel workbooks from your MongoDB records"
    >
      {loading ? (
        <LoadingState message="Loading available loans and report history..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadInitialData} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {/* Custom Report Generator */}
          <form onSubmit={handleBuilderSubmit} className="card">
            <div className="card-header" style={{ flexWrap: 'wrap' }}>
              <div>
                <h3 className="card-title">Custom Report Generator</h3>
                <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                  Configure report type, loan filter, date range, and export format
                </p>
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={Boolean(generatingKey)}
              >
                <Download size={15} />
                <span>
                  {generatingKey === 'builder' ? 'Generating Report...' : 'Generate & Download'}
                </span>
              </button>
            </div>

            {generationError && (
              <div style={{ marginBottom: '1rem' }}>
                <ErrorBanner message={generationError} />
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '0.9rem',
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="rep-type">
                  Report Type
                </label>
                <select
                  id="rep-type"
                  className="form-select"
                  value={reportType}
                  onChange={(e) => handleReportTypeChange(e.target.value)}
                >
                  <option value="complete_financial">Complete Financial Report</option>
                  <option value="loan_statement">Individual Loan Statement</option>
                  <option value="repayment_history">Repayment History</option>
                  <option value="financial_health">Financial Health Report</option>
                  <option value="analytics">Analytics Report</option>
                  <option value="complete_excel">Complete Excel Workbook</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-loan">
                  Select Loan {reportType === 'loan_statement' ? '*' : '(for Loan / Repayment reports)'}
                </label>
                <select
                  id="rep-loan"
                  className="form-select"
                  value={selectedLoanId}
                  onChange={(e) => setSelectedLoanId(e.target.value)}
                >
                  {loans.length === 0 ? (
                    <option value="">No loans available</option>
                  ) : (
                    <>
                      {reportType !== 'loan_statement' && (
                        <option value="">All Loans</option>
                      )}
                      {loans.map((loan) => (
                        <option key={loan._id} value={loan._id}>
                          {loan.lenderName} ({formatDate(loan.loanDate)})
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-range">
                  Date Range
                </label>
                <select
                  id="rep-range"
                  className="form-select"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                >
                  <option value="all">All Time</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="3m">Last 3 Months</option>
                  <option value="6m">Last 6 Months</option>
                  <option value="12m">Last 12 Months</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rep-format">
                  Format
                </label>
                <select
                  id="rep-format"
                  className="form-select"
                  value={format}
                  disabled={reportType !== 'complete_financial'}
                  onChange={(e) => setFormat(e.target.value)}
                >
                  <option value="PDF">PDF Document (.pdf)</option>
                  <option value="Excel">Excel Workbook (.xlsx)</option>
                </select>
              </div>
            </div>
          </form>

          {/* 6 One-Click Report Cards */}
          <div className="three-col-grid">
            {REPORT_CARDS.map((card) => {
              const Icon = card.icon;
              const isBusy = generatingKey === card.type;
              const isExcel = card.format === 'Excel';

              return (
                <div
                  key={card.type}
                  className="card card-interactive"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <span
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: '10px',
                          backgroundColor: isExcel ? 'var(--emerald-glow)' : 'var(--teal-glow)',
                          border: isExcel
                            ? '1px solid rgba(16, 185, 129, 0.3)'
                            : '1px solid rgba(20, 184, 166, 0.28)',
                          color: isExcel ? 'var(--emerald-400)' : 'var(--teal-400)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={20} />
                      </span>
                      <span className={`badge ${isExcel ? 'badge-low' : 'badge-active'}`}>
                        {card.format}
                      </span>
                    </div>

                    <h3 style={{ margin: '0 0 0.4rem', fontSize: '1rem', color: 'var(--text-primary)' }}>
                      {card.title}
                    </h3>
                    <p className="text-xs text-muted" style={{ margin: 0, lineHeight: 1.5 }}>
                      {card.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${isExcel ? 'btn-primary' : 'btn-outline'}`}
                    disabled={Boolean(generatingKey) || (card.type === 'loan_statement' && !selectedLoanId)}
                    onClick={() =>
                      handleDownload({
                        type: card.type,
                        loanId: card.usesLoan ? selectedLoanId : '',
                        range: card.usesRange ? dateRange : 'all',
                        exportFormat: card.format,
                        key: card.type,
                      })
                    }
                  >
                    <Download size={14} />
                    <span>{isBusy ? `Generating ${card.format}...` : `Download ${card.format}`}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Report History Section */}
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <History size={18} color="var(--teal-400)" />
                <div>
                  <h3 className="card-title">Report Generation History</h3>
                  <p className="text-muted text-xs" style={{ margin: '0.2rem 0 0' }}>
                    Metadata of previously exported reports — click Download to regenerate fresh data
                  </p>
                </div>
              </div>
            </div>

            {history.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No Reports Generated Yet"
                description="Use the report generator or any quick export card above to create your first PDF or Excel report."
              />
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Report Name</th>
                      <th>Type</th>
                      <th>Format</th>
                      <th>Generated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => {
                      const loanRef = item.loan?._id || item.loan || '';
                      const isDownloading = generatingKey === `hist-${item._id}`;
                      return (
                        <tr key={item._id}>
                          <td className="fw-600" style={{ color: 'var(--text-primary)' }}>
                            {item.reportName}
                          </td>
                          <td className="text-muted">
                            {REPORT_TYPE_LABELS[item.reportType] || item.reportType}
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                item.format === 'Excel' ? 'badge-low' : 'badge-active'
                              }`}
                            >
                              {item.format}
                            </span>
                          </td>
                          <td className="text-muted">{formatRelativeTime(item.generatedAt)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.45rem' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                disabled={Boolean(generatingKey)}
                                onClick={() =>
                                  handleDownload({
                                    type: item.reportType,
                                    loanId: loanRef,
                                    range: item.dateRange || 'all',
                                    exportFormat: item.format,
                                    key: `hist-${item._id}`,
                                  })
                                }
                              >
                                <Download size={14} />
                                <span>{isDownloading ? 'Generating...' : 'Download'}</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ color: 'var(--red-400)' }}
                                aria-label={`Delete ${item.reportName}`}
                                onClick={() => handleDeleteHistory(item._id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
