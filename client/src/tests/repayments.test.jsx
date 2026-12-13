import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { PaymentFormModal } from '../components/PaymentFormModal';
import { getPaymentStatusBadgeClass } from '../utils/formatters';

describe('Repayment UI & PaymentFormModal', () => {
  test('maps payment statuses to expected CSS badge classes', () => {
    expect(getPaymentStatusBadgeClass('Paid')).toBe('badge-low');
    expect(getPaymentStatusBadgeClass('Partially Paid')).toBe('badge-moderate');
    expect(getPaymentStatusBadgeClass('Pending')).toBe('badge-active');
    expect(getPaymentStatusBadgeClass('Overdue')).toBe('badge-critical');
  });

  test('rejects invalid zero amount and overpayment before submitting', () => {
    const onSubmit = vi.fn();
    render(
      <PaymentFormModal
        open
        loanName="Test Lender"
        totalDue={10000}
        totalPaid={2000}
        remainingBalance={8000}
        suggestedInstallment={2000}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />
    );

    const amountInput = screen.getByLabelText(/Payment Amount/i);

    fireEvent.change(amountInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Payment/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/greater than 0/i);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(amountInput, { target: { value: '9000' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Payment/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/cannot exceed the remaining balance/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits valid partial payment payload with method, reference, and notes', () => {
    const onSubmit = vi.fn();
    render(
      <PaymentFormModal
        open
        loanName="Test Lender"
        totalDue={10000}
        totalPaid={2000}
        remainingBalance={8000}
        suggestedInstallment={2000}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText(/Payment Amount/i), { target: { value: '1500' } });
    fireEvent.change(screen.getByLabelText(/Payment Method/i), { target: { value: 'Cash' } });
    fireEvent.change(screen.getByLabelText(/Transaction Reference/i), {
      target: { value: 'REC-101' },
    });
    fireEvent.change(screen.getByLabelText(/Notes/i), {
      target: { value: 'Partial cash installment' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Confirm Payment/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 1500,
        paymentMethod: 'Cash',
        transactionReference: 'REC-101',
        notes: 'Partial cash installment',
      })
    );
  });
});
