import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoanForm } from '../components/LoanForm';
import { LoadingState } from '../components/LoadingState';
import { ErrorBanner } from '../components/ErrorBanner';
import { getLoanById, updateLoan } from '../services/loanService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

export const EditLoanPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const fetchLoan = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await getLoanById(id);
      setLoan(response.data.loan);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Unable to load loan details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLoan();
  }, [fetchLoan]);

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      await updateLoan(id, payload);
      showToast('Loan updated and re-analyzed successfully.', 'success');
      navigate(`/loans/${id}/analysis`);
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Failed to update loan.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Edit Loan Details"
      subtitle="Update loan terms and recalculate interest and risk metrics"
    >
      {loading ? (
        <LoadingState message="Loading loan details..." />
      ) : loadError ? (
        <ErrorBanner message={loadError} onRetry={fetchLoan} />
      ) : (
        <LoanForm
          initialValues={loan}
          onSubmit={handleUpdate}
          submitLabel="Update Loan"
          loading={submitting}
          serverError={submitError}
          onCancel={() => navigate(`/loans/${id}/analysis`)}
        />
      )}
    </DashboardLayout>
  );
};
