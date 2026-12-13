import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoanForm } from '../components/LoanForm';
import { createLoan } from '../services/loanService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

export const AddLoanPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const prefill = location.state?.prefill || null;

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      const response = await createLoan(payload);
      const createdId = response.data.loan._id;
      showToast('Loan recorded and analyzed successfully.', 'success');
      navigate(`/loans/${createdId}/analysis`);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to save loan. Please check your inputs.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Record a New Loan"
      subtitle="Enter the loan terms to calculate true borrowing cost and run risk analysis"
    >
      <LoanForm
        initialValues={prefill}
        onSubmit={handleCreate}
        submitLabel="Save & Analyze Loan"
        loading={submitting}
        serverError={serverError}
        onCancel={() => navigate('/loans')}
      />
    </DashboardLayout>
  );
};
