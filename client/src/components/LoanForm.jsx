import { useEffect, useState } from 'react';
import { ErrorBanner } from './ErrorBanner';

const getInitialState = (initialValues) => ({
  lenderName: initialValues?.lenderName || '',
  principalAmount: initialValues?.principalAmount ?? '',
  interestInputType: initialValues?.interestInputType || 'rate',
  interestRate: initialValues?.interestRate ?? '',
  interestRatePeriod: initialValues?.interestRatePeriod || 'monthly',
  interestAmount: initialValues?.interestAmount ?? '',
  interestMethod: initialValues?.interestMethod || 'simple',
  loanDate: initialValues?.loanDate
    ? new Date(initialValues.loanDate).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0],
  repaymentFrequency: initialValues?.repaymentFrequency || 'monthly',
  repaymentAmount: initialValues?.repaymentAmount ?? '',
  loanDurationValue: initialValues?.loanDurationValue ?? '',
  loanDurationUnit: initialValues?.loanDurationUnit || 'months',
  additionalCharges: initialValues?.additionalCharges ?? 0,
  termsClarity: initialValues?.termsClarity || 'clear',
  repaymentStatus: initialValues?.repaymentStatus || 'active',
  description: initialValues?.description || '',
});

export const LoanForm = ({
  initialValues = null,
  onSubmit,
  submitLabel = 'Save Loan',
  loading = false,
  serverError = '',
  onCancel,
}) => {
  const [formData, setFormData] = useState(() => getInitialState(initialValues));
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setFormData(getInitialState(initialValues));
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!formData.lenderName.trim() || formData.lenderName.trim().length < 2) {
      errors.lenderName = 'Lender name must be at least 2 characters.';
    }
    const principal = Number(formData.principalAmount);
    if (!formData.principalAmount || Number.isNaN(principal) || principal <= 0) {
      errors.principalAmount = 'Enter a principal amount greater than 0.';
    }
    if (formData.interestInputType === 'rate') {
      const rate = Number(formData.interestRate);
      if (formData.interestRate === '' || Number.isNaN(rate) || rate < 0) {
        errors.interestRate = 'Enter a valid interest rate (0 or higher).';
      }
    } else if (formData.interestAmount !== '') {
      const amt = Number(formData.interestAmount);
      if (Number.isNaN(amt) || amt < 0) {
        errors.interestAmount = 'Interest amount cannot be negative.';
      }
    }
    if (!formData.loanDate) {
      errors.loanDate = 'Loan date is required.';
    }
    const duration = Number(formData.loanDurationValue);
    if (!formData.loanDurationValue || Number.isNaN(duration) || duration < 1) {
      errors.loanDurationValue = 'Loan duration must be at least 1.';
    }
    if (formData.additionalCharges !== '' && Number(formData.additionalCharges) < 0) {
      errors.additionalCharges = 'Additional charges cannot be negative.';
    }
    if (formData.repaymentAmount !== '' && Number(formData.repaymentAmount) < 0) {
      errors.repaymentAmount = 'Repayment installment cannot be negative.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      lenderName: formData.lenderName.trim(),
      principalAmount: Number(formData.principalAmount),
      interestInputType: formData.interestInputType,
      interestRate:
        formData.interestInputType === 'rate' ? Number(formData.interestRate || 0) : 0,
      interestRatePeriod: formData.interestRatePeriod,
      interestAmount:
        formData.interestInputType === 'amount' ? Number(formData.interestAmount || 0) : 0,
      interestMethod: formData.interestMethod,
      loanDate: formData.loanDate,
      repaymentFrequency: formData.repaymentFrequency,
      repaymentAmount:
        formData.repaymentAmount === '' ? 0 : Number(formData.repaymentAmount),
      loanDurationValue: Number(formData.loanDurationValue),
      loanDurationUnit: formData.loanDurationUnit,
      additionalCharges:
        formData.additionalCharges === '' ? 0 : Number(formData.additionalCharges),
      termsClarity: formData.termsClarity,
      repaymentStatus: formData.repaymentStatus,
      description: formData.description.trim(),
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="card" noValidate>
      {serverError && (
        <div style={{ marginBottom: '1rem' }}>
          <ErrorBanner message={serverError} />
        </div>
      )}

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="lenderName">
            Lender Name *
          </label>
          <input
            id="lenderName"
            name="lenderName"
            type="text"
            className={`form-input ${fieldErrors.lenderName ? 'has-error' : ''}`}
            placeholder="e.g., Local Shop Financier, Ramesh Credit"
            value={formData.lenderName}
            onChange={handleChange}
          />
          {fieldErrors.lenderName && <span className="form-error">{fieldErrors.lenderName}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="principalAmount">
            Principal Amount (₹) *
          </label>
          <input
            id="principalAmount"
            name="principalAmount"
            type="number"
            min="1"
            step="any"
            className={`form-input ${fieldErrors.principalAmount ? 'has-error' : ''}`}
            placeholder="e.g., 25000"
            value={formData.principalAmount}
            onChange={handleChange}
          />
          {fieldErrors.principalAmount && (
            <span className="form-error">{fieldErrors.principalAmount}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="interestInputType">
            How Was Interest Stated?
          </label>
          <select
            id="interestInputType"
            name="interestInputType"
            className="form-select"
            value={formData.interestInputType}
            onChange={handleChange}
          >
            <option value="rate">As an Interest Rate (%)</option>
            <option value="amount">As a Fixed Interest Amount (₹)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="interestMethod">
            Interest Calculation Method *
          </label>
          <select
            id="interestMethod"
            name="interestMethod"
            className="form-select"
            value={formData.interestMethod}
            onChange={handleChange}
          >
            <option value="simple">Simple Interest</option>
            <option value="compound">Compound Interest</option>
            <option value="flat_amount">Flat Interest Amount</option>
          </select>
        </div>

        {formData.interestInputType === 'rate' ? (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="interestRate">
                Interest Rate (%) *
              </label>
              <input
                id="interestRate"
                name="interestRate"
                type="number"
                min="0"
                step="any"
                className={`form-input ${fieldErrors.interestRate ? 'has-error' : ''}`}
                placeholder="e.g., 3"
                value={formData.interestRate}
                onChange={handleChange}
              />
              {fieldErrors.interestRate && (
                <span className="form-error">{fieldErrors.interestRate}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="interestRatePeriod">
                Interest Rate Period
              </label>
              <select
                id="interestRatePeriod"
                name="interestRatePeriod"
                className="form-select"
                value={formData.interestRatePeriod}
                onChange={handleChange}
              >
                <option value="monthly">Per Month (% / month)</option>
                <option value="annual">Per Year (% / annum)</option>
              </select>
            </div>
          </>
        ) : (
          <div className="form-group full-width">
            <label className="form-label" htmlFor="interestAmount">
              Stated Total Interest Amount (₹)
            </label>
            <input
              id="interestAmount"
              name="interestAmount"
              type="number"
              min="0"
              step="any"
              className={`form-input ${fieldErrors.interestAmount ? 'has-error' : ''}`}
              placeholder="Leave 0 if you only know the installment amount below"
              value={formData.interestAmount}
              onChange={handleChange}
            />
            <span className="form-hint">
              If left 0 and you enter a repayment installment below, KhataShield infers the implied interest automatically.
            </span>
            {fieldErrors.interestAmount && (
              <span className="form-error">{fieldErrors.interestAmount}</span>
            )}
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="loanDate">
            Loan Date *
          </label>
          <input
            id="loanDate"
            name="loanDate"
            type="date"
            className={`form-input ${fieldErrors.loanDate ? 'has-error' : ''}`}
            value={formData.loanDate}
            onChange={handleChange}
          />
          {fieldErrors.loanDate && <span className="form-error">{fieldErrors.loanDate}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="repaymentFrequency">
            Repayment Frequency *
          </label>
          <select
            id="repaymentFrequency"
            name="repaymentFrequency"
            className="form-select"
            value={formData.repaymentFrequency}
            onChange={handleChange}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="lump_sum">Lump Sum (End of Tenure)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="loanDurationValue">
            Loan Duration *
          </label>
          <input
            id="loanDurationValue"
            name="loanDurationValue"
            type="number"
            min="1"
            className={`form-input ${fieldErrors.loanDurationValue ? 'has-error' : ''}`}
            placeholder="e.g., 90 or 12"
            value={formData.loanDurationValue}
            onChange={handleChange}
          />
          {fieldErrors.loanDurationValue && (
            <span className="form-error">{fieldErrors.loanDurationValue}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="loanDurationUnit">
            Duration Unit *
          </label>
          <select
            id="loanDurationUnit"
            name="loanDurationUnit"
            className="form-select"
            value={formData.loanDurationUnit}
            onChange={handleChange}
          >
            <option value="days">Days</option>
            <option value="weeks">Weeks</option>
            <option value="months">Months</option>
            <option value="years">Years</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="repaymentAmount">
            Demanded Installment Amount (₹, optional)
          </label>
          <input
            id="repaymentAmount"
            name="repaymentAmount"
            type="number"
            min="0"
            step="any"
            className={`form-input ${fieldErrors.repaymentAmount ? 'has-error' : ''}`}
            placeholder="Amount demanded per installment"
            value={formData.repaymentAmount}
            onChange={handleChange}
          />
          {fieldErrors.repaymentAmount && (
            <span className="form-error">{fieldErrors.repaymentAmount}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="additionalCharges">
            Additional / Hidden Charges (₹)
          </label>
          <input
            id="additionalCharges"
            name="additionalCharges"
            type="number"
            min="0"
            step="any"
            className={`form-input ${fieldErrors.additionalCharges ? 'has-error' : ''}`}
            placeholder="Processing fee, file fee, deducted amount"
            value={formData.additionalCharges}
            onChange={handleChange}
          />
          {fieldErrors.additionalCharges && (
            <span className="form-error">{fieldErrors.additionalCharges}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="termsClarity">
            Clarity of Loan Terms
          </label>
          <select
            id="termsClarity"
            name="termsClarity"
            className="form-select"
            value={formData.termsClarity}
            onChange={handleChange}
          >
            <option value="clear">Clear Written Terms</option>
            <option value="verbal_only">Verbal Agreement Only</option>
            <option value="unclear">Unclear / Changing Terms</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="repaymentStatus">
            Repayment Status
          </label>
          <select
            id="repaymentStatus"
            name="repaymentStatus"
            className="form-select"
            value={formData.repaymentStatus}
            onChange={handleChange}
          >
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
            <option value="defaulted">Defaulted</option>
          </select>
        </div>

        <div className="form-group full-width">
          <label className="form-label" htmlFor="description">
            Loan Notes / Purpose
          </label>
          <textarea
            id="description"
            name="description"
            rows="3"
            className="form-textarea"
            placeholder="Purpose of loan, collateral or verbal promises, penalty conditions..."
            value={formData.description}
            onChange={handleChange}
          />
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '0.75rem',
          marginTop: '1.25rem',
          paddingTop: '1rem',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};
