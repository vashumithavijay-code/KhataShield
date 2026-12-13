/**
 * Formatting helpers for currency, percentages, dates, and loan labels.
 */

export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
};

export const formatPercent = (value) => {
  const parsed = Number(value);
  const safeNum = Number.isFinite(parsed) ? parsed : 0;
  const formatted = Number(safeNum.toFixed(2)) || 0;
  return `${formatted}%`;
};

export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatFrequency = (freq) => {
  const labels = {
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    lump_sum: 'Lump Sum',
  };
  return labels[freq] || freq;
};

export const formatMethod = (method) => {
  const labels = {
    simple: 'Simple Interest',
    compound: 'Compound Interest',
    flat_amount: 'Flat Interest Amount',
  };
  return labels[method] || method;
};

export const formatStatus = (status) => {
  const labels = {
    active: 'Active',
    completed: 'Completed',
    overdue: 'Overdue',
    defaulted: 'Defaulted',
  };
  return labels[status] || status;
};

export const formatTermsClarity = (clarity) => {
  const labels = {
    clear: 'Clear Written Terms',
    verbal_only: 'Verbal Agreement Only',
    unclear: 'Unclear / Changing Terms',
  };
  return labels[clarity] || clarity;
};

export const getRiskBadgeClass = (category) => {
  switch ((category || '').toLowerCase()) {
    case 'low':
      return 'badge-low';
    case 'moderate':
      return 'badge-moderate';
    case 'high':
      return 'badge-high';
    case 'critical':
      return 'badge-critical';
    default:
      return 'badge-low';
  }
};

export const getStatusBadgeClass = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'completed':
      return 'badge-completed';
    case 'overdue':
    case 'defaulted':
      return 'badge-overdue';
    case 'active':
    default:
      return 'badge-active';
  }
};

export const getPaymentStatusBadgeClass = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'paid':
      return 'badge-low';
    case 'partially paid':
      return 'badge-moderate';
    case 'overdue':
      return 'badge-critical';
    case 'pending':
    default:
      return 'badge-active';
  }
};

export const getPriorityBadgeClass = (priority) => {
  switch ((priority || '').toLowerCase()) {
    case 'high':
      return 'badge-critical';
    case 'medium':
      return 'badge-moderate';
    case 'low':
    default:
      return 'badge-low';
  }
};

export const formatNotificationCategory = (category) => {
  const labels = {
    repayment_reminder: 'Repayment Reminder',
    overdue_alert: 'Overdue Alert',
    financial_health: 'Financial Health',
    loan_alert: 'Loan Alert',
  };
  return labels[category] || category;
};

export const formatRelativeTime = (dateValue) => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';

  const diffSeconds = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateValue);
};
