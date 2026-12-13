import { useEffect, useState } from 'react';
import { IndianRupee, X } from 'lucide-react';
import { ErrorBanner } from './ErrorBanner';
import { formatCurrency } from '../utils/formatters';

export const PaymentFormModal = ({
  open,
  loanName = '',
  totalDue = 0,
  totalPaid = 0,
  remainingBalance = 0,
  suggestedInstallment = 0,
  loading = false,
  serverError = '',
  onSubmit,
  onClose,
}) => {
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionReference, setTransactionReference] = useState('');
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (open) {
      const defaultAmt =
        suggestedInstallment > 0
          ? Math.min(remainingBalance, suggestedInstallment)
          : remainingBalance;
      setAmount(defaultAmt > 0 ? String(defaultAmt) : '');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentMethod('UPI');
      setTransactionReference('');
      setNotes('');
      setValidationError('');
    }
  }, [open, remainingBalance, suggestedInstallment]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    const parsedAmount = Number(amount);
    if (!amount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setValidationError('Payment amount must be greater than 0.');
      return;
    }

    if (parsedAmount > Number(remainingBalance) + 0.005) {
      setValidationError(
        `Payment amount cannot exceed the remaining balance of ${formatCurrency(remainingBalance)}.`
      );
      return;
    }

    if (!paymentDate) {
      setValidationError('Please select a payment date.');
      return;
    }

    onSubmit({
      amount: parsedAmount,
      paymentDate,
      paymentMethod,
      transactionReference: transactionReference.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="record-payment-title">
      <div className="modal-card" style={{ maxWidth: '500px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                backgroundColor: 'var(--teal-glow)',
                border: '1px solid rgba(20, 184, 166, 0.3)',
                color: 'var(--teal-400)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IndianRupee size={18} />
            </span>
            <div>
              <h3 id="record-payment-title" style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-primary)' }}>
                Record Repayment
              </h3>
              {loanName && (
                <div className="text-xs text-muted">{loanName}</div>
              )}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close payment modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Balance Context */}
        <div
          className="surface-tile"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.5rem',
            marginBottom: '1rem',
            textAlign: 'center',
          }}
        >
          <div>
            <div className="text-xs text-muted">Total Due</div>
            <div className="fw-700 text-sm">{formatCurrency(totalDue)}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Paid So Far</div>
            <div className="fw-700 text-sm" style={{ color: 'var(--emerald-400)' }}>
              {formatCurrency(totalPaid)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted">Remaining</div>
            <div className="fw-700 text-sm" style={{ color: 'var(--teal-400)' }}>
              {formatCurrency(remainingBalance)}
            </div>
          </div>
        </div>

        {(validationError || serverError) && (
          <div style={{ marginBottom: '0.9rem' }}>
            <ErrorBanner message={validationError || serverError} />
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }} noValidate>
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="repayment-amount">
                Payment Amount (₹) *
              </label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {suggestedInstallment > 0 && suggestedInstallment < remainingBalance && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '0.15rem 0.45rem', fontSize: '0.72rem', color: 'var(--teal-400)' }}
                    onClick={() => setAmount(String(suggestedInstallment))}
                  >
                    Installment ({formatCurrency(suggestedInstallment)})
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.15rem 0.45rem', fontSize: '0.72rem', color: 'var(--emerald-400)' }}
                  onClick={() => setAmount(String(remainingBalance))}
                >
                  Pay Full ({formatCurrency(remainingBalance)})
                </button>
              </div>
            </div>
            <input
              id="repayment-amount"
              type="number"
              min="0.01"
              step="any"
              className="form-input"
              placeholder="Enter amount paid"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="repayment-date">
                Payment Date *
              </label>
              <input
                id="repayment-date"
                type="date"
                className="form-input"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="repayment-method">
                Payment Method *
              </label>
              <select
                id="repayment-method"
                className="form-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="repayment-ref">
              Transaction Reference (optional)
            </label>
            <input
              id="repayment-ref"
              type="text"
              className="form-input"
              placeholder="e.g., UTR number, receipt ID"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="repayment-notes">
              Notes (optional)
            </label>
            <textarea
              id="repayment-notes"
              rows="2"
              className="form-textarea"
              placeholder="e.g., Paid in cash to collector, receipt signed"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.65rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Recording...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
