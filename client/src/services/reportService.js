import api from './api';

const extractFilenameFromHeader = (headerValue, fallback) => {
  if (!headerValue) return fallback;
  const match = /filename="?([^";]+)"?/i.exec(headerValue);
  return match?.[1] || fallback;
};

const parseBlobErrorMessage = async (error, fallback) => {
  const data = error?.response?.data;
  if (data && typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return parsed.message;
    } catch {
      return fallback;
    }
  }
  return error?.response?.data?.message || fallback;
};

const triggerBrowserDownload = (blob, fileName) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const getReportEndpointConfig = ({
  reportType,
  loanId = '',
  range = 'all',
  format = 'PDF',
}) => {
  const effectiveType =
    reportType === 'complete_financial' && format === 'Excel'
      ? 'complete_excel'
      : reportType;

  switch (effectiveType) {
    case 'loan_statement':
      return {
        url: `/reports/loans/${loanId}/pdf`,
        params: {},
        fallbackName: 'khatashield-loan-statement.pdf',
      };
    case 'repayment_history':
      return {
        url: '/reports/repayments/pdf',
        params: loanId ? { range, loanId } : { range },
        fallbackName: 'khatashield-repayment-history.pdf',
      };
    case 'financial_health':
      return {
        url: '/reports/financial-health/pdf',
        params: {},
        fallbackName: 'khatashield-financial-health.pdf',
      };
    case 'analytics':
      return {
        url: '/reports/analytics/pdf',
        params: { range },
        fallbackName: 'khatashield-analytics.pdf',
      };
    case 'complete_excel':
      return {
        url: '/reports/complete/excel',
        params: { range },
        fallbackName: 'khatashield-complete-workbook.xlsx',
      };
    case 'complete_financial':
    default:
      return {
        url: '/reports/complete/pdf',
        params: { range },
        fallbackName: 'khatashield-complete-report.pdf',
      };
  }
};

export const downloadReportFile = async (options) => {
  const { url, params, fallbackName } = getReportEndpointConfig(options);

  try {
    const response = await api.get(url, {
      params,
      responseType: 'blob',
    });

    const contentDisposition = response.headers?.['content-disposition'];
    const fileName = extractFilenameFromHeader(contentDisposition, fallbackName);
    const blob =
      response.data instanceof Blob ? response.data : new Blob([response.data]);

    triggerBrowserDownload(blob, fileName);
    return { fileName };
  } catch (error) {
    const message = await parseBlobErrorMessage(
      error,
      'Failed to generate report. Please try again.'
    );
    throw new Error(message);
  }
};

export const getReportHistory = async () => {
  const response = await api.get('/reports/history');
  return response.data;
};

export const deleteReportHistoryItem = async (id) => {
  const response = await api.delete(`/reports/history/${id}`);
  return response.data;
};
