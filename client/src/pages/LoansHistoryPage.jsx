import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart2,
  Edit3,
  ListOrdered,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { RiskBadge } from '../components/RiskBadge';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { ConfirmModal } from '../components/ConfirmModal';
import { deleteLoan, getLoans } from '../services/loanService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import {
  formatCurrency,
  formatDate,
  formatFrequency,
  formatMethod,
  formatPercent,
  formatStatus,
  getStatusBadgeClass,
} from '../utils/formatters';

export const LoansHistoryPage = () => {
  const { showToast } = useToast();

  const [loans, setLoans] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    riskCategory: '',
    frequency: '',
    sortBy: 'createdAt',
    order: 'desc',
    page: 1,
    limit: 10,
  });

  const [searchInput, setSearchInput] = useState('');
  const [loanToDelete, setLoanToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadLoans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getLoans(filters);
      setLoans(response.data.loans);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch loan history.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadLoans();
  }, [loadLoans]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      status: '',
      riskCategory: '',
      frequency: '',
      sortBy: 'createdAt',
      order: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const confirmDelete = async () => {
    if (!loanToDelete) return;
    setDeleting(true);
    try {
      await deleteLoan(loanToDelete._id);
      showToast('Loan deleted successfully.', 'success');
      setLoanToDelete(null);
      loadLoans();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete loan.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Loan History & Ledger"
      subtitle="Search, filter, sort, update, and analyze all your recorded loans"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Filter Bar */}
        <div className="card">
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '0.75rem',
              alignItems: 'end',
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="loan-search">
                Search Lender / Notes
              </label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input
                  id="loan-search"
                  type="text"
                  className="form-input"
                  placeholder="Lender name..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className="btn btn-navy btn-sm" aria-label="Search loans">
                  <Search size={16} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-status">
                Status
              </label>
              <select
                id="filter-status"
                name="status"
                className="form-select"
                value={filters.status}
                onChange={handleFilterChange}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
                <option value="defaulted">Defaulted</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-risk">
                Risk Level
              </label>
              <select
                id="filter-risk"
                name="riskCategory"
                className="form-select"
                value={filters.riskCategory}
                onChange={handleFilterChange}
              >
                <option value="">All Risk Levels</option>
                <option value="Low">Low Risk</option>
                <option value="Moderate">Moderate Risk</option>
                <option value="High">High Risk</option>
                <option value="Critical">Critical Risk</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-freq">
                Frequency
              </label>
              <select
                id="filter-freq"
                name="frequency"
                className="form-select"
                value={filters.frequency}
                onChange={handleFilterChange}
              >
                <option value="">All Frequencies</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="lump_sum">Lump Sum</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-sort">
                Sort By
              </label>
              <select
                id="filter-sort"
                name="sortBy"
                className="form-select"
                value={filters.sortBy}
                onChange={handleFilterChange}
              >
                <option value="createdAt">Recently Added</option>
                <option value="loanDate">Loan Date</option>
                <option value="principalAmount">Principal Amount</option>
                <option value="totalRepayment">Total Repayment</option>
                <option value="riskScore">Risk Score</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="filter-order">
                Order
              </label>
              <select
                id="filter-order"
                name="order"
                className="form-select"
                value={filters.order}
                onChange={handleFilterChange}
              >
                <option value="desc">Highest / Newest First</option>
                <option value="asc">Lowest / Oldest First</option>
              </select>
            </div>
          </form>

          {(filters.search || filters.status || filters.riskCategory || filters.frequency) && (
            <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearFilters}>
                Clear Filters
              </button>
            </div>
          )}
        </div>

        {/* Loan Results */}
        {loading ? (
          <LoadingState message="Loading your loan records..." />
        ) : error ? (
          <ErrorBanner message={error} onRetry={loadLoans} />
        ) : loans.length === 0 ? (
          <EmptyState
            icon={ListOrdered}
            title="No Matching Loans Found"
            description={
              filters.search || filters.status || filters.riskCategory || filters.frequency
                ? 'Try clearing or adjusting your search filters.'
                : 'You have not recorded any loans yet. Add a loan to start analyzing its true cost.'
            }
            action={
              filters.search || filters.status || filters.riskCategory || filters.frequency ? (
                <button type="button" className="btn btn-outline" onClick={handleClearFilters}>
                  Reset Filters
                </button>
              ) : (
                <Link to="/loans/new" className="btn btn-primary">
                  <PlusCircle size={17} />
                  <span>Add Your First Loan</span>
                </Link>
              )
            }
          />
        ) : (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                Showing {loans.length} of {pagination.total} Loan(s)
              </h3>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lender</th>
                    <th>Date</th>
                    <th>Principal</th>
                    <th>Interest &amp; Fees</th>
                    <th>Total Due / Remaining</th>
                    <th>All-In EAR</th>
                    <th>Method / Schedule</th>
                    <th>Status</th>
                    <th>Risk</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((loan) => (
                    <tr key={loan._id}>
                      <td>
                        <div className="fw-600">{loan.lenderName}</div>
                        {loan.description && (
                          <div className="text-xs text-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {loan.description}
                          </div>
                        )}
                      </td>
                      <td>{formatDate(loan.loanDate)}</td>
                      <td>{formatCurrency(loan.principalAmount)}</td>
                      <td>
                        {formatCurrency(
                          (loan.calculation?.totalInterest || 0) + (loan.additionalCharges || 0)
                        )}
                      </td>
                      <td>
                        <div className="fw-600">{formatCurrency(loan.calculation?.totalRepayment)}</div>
                        {loan.repaymentSummary && (
                          <div className="text-xs text-muted">
                            Bal: {formatCurrency(loan.repaymentSummary.remainingBalance)} ({loan.repaymentSummary.progressPercentage}%)
                          </div>
                        )}
                      </td>
                      <td>{formatPercent(loan.calculation?.allInEffectiveAnnualRate)}</td>
                      <td>
                        <div className="text-sm">{formatMethod(loan.interestMethod)}</div>
                        <div className="text-xs text-muted">
                          {formatFrequency(loan.repaymentFrequency)} • {loan.loanDurationValue}{' '}
                          {loan.loanDurationUnit}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(loan.repaymentStatus)}`}>
                          {formatStatus(loan.repaymentStatus)}
                        </span>
                      </td>
                      <td>
                        <RiskBadge
                          category={loan.riskAssessment?.riskCategory}
                          score={loan.riskAssessment?.riskScore}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <Link
                            to={`/loans/${loan._id}/analysis`}
                            className="btn btn-outline btn-sm"
                            title="View Full Analysis"
                          >
                            <BarChart2 size={14} />
                            <span>Analyze</span>
                          </Link>
                          <Link
                            to={`/loans/${loan._id}/edit`}
                            className="btn btn-outline btn-sm"
                            title="Edit Loan"
                          >
                            <Edit3 size={14} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: 'var(--red-400)' }}
                            onClick={() => setLoanToDelete(loan)}
                            title="Delete Loan"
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

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <span className="text-sm text-muted">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(loanToDelete)}
        title="Delete Loan Record"
        message={`Are you sure you want to permanently delete the loan from "${loanToDelete?.lenderName}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setLoanToDelete(null)}
      />
    </DashboardLayout>
  );
};
