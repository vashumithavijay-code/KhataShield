import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { RiskMeterCard } from '../components/RiskMeterCard';
import { ErrorBanner } from '../components/ErrorBanner';
import { previewLoanCalculation } from '../services/analysisService';
import { getApiErrorMessage } from '../services/api';
import { formatCurrency, formatPercent } from '../utils/formatters';

const DEFAULT_INPUT = {
  lenderName: 'Sample Lender',
  principalAmount: 20000,
  interestInputType: 'rate',
  interestRate: 3,
  interestRatePeriod: 'monthly',
  interestAmount: 0,
  interestMethod: 'simple',
  repaymentFrequency: 'monthly',
  repaymentAmount: 0,
  loanDurationValue: 6,
  loanDurationUnit: 'months',
  additionalCharges: 500,
  termsClarity: 'clear',
};

export const CalculatorPage = () => {
  const navigate = useNavigate();

  const [inputs, setInputs] = useState(DEFAULT_INPUT);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runCalculation = useCallback(async (payloadInputs) => {
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...payloadInputs,
        principalAmount: Number(payloadInputs.principalAmount),
        interestRate:
          payloadInputs.interestInputType === 'rate' ? Number(payloadInputs.interestRate || 0) : 0,
        interestAmount:
          payloadInputs.interestInputType === 'amount'
            ? Number(payloadInputs.interestAmount || 0)
            : 0,
        repaymentAmount: Number(payloadInputs.repaymentAmount || 0),
        loanDurationValue: Number(payloadInputs.loanDurationValue),
        additionalCharges: Number(payloadInputs.additionalCharges || 0),
        loanDate: new Date().toISOString().split('T')[0],
      };
      const response = await previewLoanCalculation(payload);
      setResult(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to calculate loan metrics. Check your inputs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runCalculation(DEFAULT_INPUT);
  }, [runCalculation]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setInputs((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runCalculation(inputs);
  };

  const handleSaveAsLoan = () => {
    navigate('/loans/new', {
      state: {
        prefill: {
          ...inputs,
          lenderName: '',
        },
      },
    });
  };

  const calc = result?.calculation;
  const risk = result?.riskAssessment;

  return (
    <DashboardLayout
      title="Loan Interest & Risk Calculator"
      subtitle="Test loan offers before borrowing — compare simple vs. compound interest and effective annual rates"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="two-col-grid" style={{ alignItems: 'start' }}>
          {/* Calculator Inputs */}
          <form onSubmit={handleSubmit} className="card">
            <div className="card-header">
              <h3 className="card-title">Enter Loan Offer Terms</h3>
            </div>

            {error && (
              <div style={{ marginBottom: '1rem' }}>
                <ErrorBanner message={error} />
              </div>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="calc-principal">
                  Principal Amount (₹)
                </label>
                <input
                  id="calc-principal"
                  name="principalAmount"
                  type="number"
                  min="1"
                  className="form-input"
                  value={inputs.principalAmount}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-method">
                  Calculation Method
                </label>
                <select
                  id="calc-method"
                  name="interestMethod"
                  className="form-select"
                  value={inputs.interestMethod}
                  onChange={handleChange}
                >
                  <option value="simple">Simple Interest</option>
                  <option value="compound">Compound Interest</option>
                  <option value="flat_amount">Flat Interest Amount</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-input-type">
                  Interest Input Type
                </label>
                <select
                  id="calc-input-type"
                  name="interestInputType"
                  className="form-select"
                  value={inputs.interestInputType}
                  onChange={handleChange}
                >
                  <option value="rate">Interest Rate (%)</option>
                  <option value="amount">Interest Amount (₹)</option>
                </select>
              </div>

              {inputs.interestInputType === 'rate' ? (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="calc-rate">
                      Interest Rate (%)
                    </label>
                    <input
                      id="calc-rate"
                      name="interestRate"
                      type="number"
                      min="0"
                      step="any"
                      className="form-input"
                      value={inputs.interestRate}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="calc-period">
                      Rate Period
                    </label>
                    <select
                      id="calc-period"
                      name="interestRatePeriod"
                      className="form-select"
                      value={inputs.interestRatePeriod}
                      onChange={handleChange}
                    >
                      <option value="monthly">Per Month</option>
                      <option value="annual">Per Year (Annual)</option>
                    </select>
                  </div>
                </>
              ) : (
                <div className="form-group">
                  <label className="form-label" htmlFor="calc-int-amt">
                    Fixed Interest Amount (₹)
                  </label>
                  <input
                    id="calc-int-amt"
                    name="interestAmount"
                    type="number"
                    min="0"
                    step="any"
                    className="form-input"
                    value={inputs.interestAmount}
                    onChange={handleChange}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="calc-freq">
                  Repayment Frequency
                </label>
                <select
                  id="calc-freq"
                  name="repaymentFrequency"
                  className="form-select"
                  value={inputs.repaymentFrequency}
                  onChange={handleChange}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="lump_sum">Lump Sum</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-duration">
                  Loan Duration
                </label>
                <input
                  id="calc-duration"
                  name="loanDurationValue"
                  type="number"
                  min="1"
                  className="form-input"
                  value={inputs.loanDurationValue}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-unit">
                  Duration Unit
                </label>
                <select
                  id="calc-unit"
                  name="loanDurationUnit"
                  className="form-select"
                  value={inputs.loanDurationUnit}
                  onChange={handleChange}
                >
                  <option value="days">Days</option>
                  <option value="weeks">Weeks</option>
                  <option value="months">Months</option>
                  <option value="years">Years</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-charges">
                  Additional Charges (₹)
                </label>
                <input
                  id="calc-charges"
                  name="additionalCharges"
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  value={inputs.additionalCharges}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-repay-amt">
                  Stated Installment (₹, optional)
                </label>
                <input
                  id="calc-repay-amt"
                  name="repaymentAmount"
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  value={inputs.repaymentAmount}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="calc-clarity">
                  Terms Clarity
                </label>
                <select
                  id="calc-clarity"
                  name="termsClarity"
                  className="form-select"
                  value={inputs.termsClarity}
                  onChange={handleChange}
                >
                  <option value="clear">Clear Written Terms</option>
                  <option value="verbal_only">Verbal Agreement Only</option>
                  <option value="unclear">Unclear / Changing Terms</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Calculator size={16} />
                <span>{loading ? 'Calculating...' : 'Calculate Loan Cost & Risk'}</span>
              </button>
              <button type="button" className="btn btn-outline" onClick={handleSaveAsLoan}>
                <PlusCircle size={16} />
                <span>Save This as a Loan</span>
              </button>
            </div>
          </form>

          {/* Calculation Results */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 className="card-title">Calculated Borrowing Cost</h3>
            </div>

            {calc ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Total Interest</div>
                    <div className="fw-700" style={{ fontSize: '1.2rem' }}>
                      {formatCurrency(calc.totalInterest)}
                    </div>
                  </div>
                  <div
                    className="surface-tile"
                    style={{ backgroundColor: 'var(--teal-glow)', borderColor: 'rgba(20, 184, 166, 0.3)' }}
                  >
                    <div className="text-xs" style={{ color: 'var(--teal-400)' }}>Total Repayment</div>
                    <div className="fw-700" style={{ fontSize: '1.2rem', color: 'var(--teal-400)' }}>
                      {formatCurrency(calc.totalRepayment)}
                    </div>
                  </div>
                  <div className="surface-tile">
                    <div className="text-xs text-muted">Nominal Annual Rate</div>
                    <div className="fw-700" style={{ fontSize: '1.1rem' }}>
                      {formatPercent(calc.nominalAnnualRate)}
                    </div>
                  </div>
                  <div
                    className="surface-tile"
                    style={{ backgroundColor: 'var(--amber-glow)', borderColor: 'rgba(245, 158, 11, 0.3)' }}
                  >
                    <div className="text-xs" style={{ color: 'var(--amber-400)' }}>All-In Effective Annual Rate</div>
                    <div className="fw-700" style={{ fontSize: '1.1rem', color: 'var(--amber-400)' }}>
                      {formatPercent(calc.allInEffectiveAnnualRate)}
                    </div>
                  </div>
                </div>

                <div
                  className="surface-tile"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '0.5rem',
                    textAlign: 'center',
                  }}
                >
                  <div>
                    <div className="text-xs text-muted">Daily</div>
                    <div className="fw-700">{formatCurrency(calc.repaymentBreakdown?.daily)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted">Weekly</div>
                    <div className="fw-700">{formatCurrency(calc.repaymentBreakdown?.weekly)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted">Monthly</div>
                    <div className="fw-700">{formatCurrency(calc.repaymentBreakdown?.monthly)}</div>
                  </div>
                </div>

                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <div className="fw-600" style={{ marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
                    Calculation Assumptions
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                    {(calc.assumptions || []).map((note, idx) => (
                      <li key={idx} style={{ marginBottom: '0.3rem' }}>
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <p className="text-muted text-sm">Enter loan details and click Calculate.</p>
            )}
          </div>
        </div>

        {/* Live Risk Preview */}
        {risk && <RiskMeterCard riskAssessment={risk} />}
      </div>
    </DashboardLayout>
  );
};
