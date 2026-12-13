import api from './api';

export const getAnalyticsOverview = async (range = 'all') => {
  const response = await api.get('/analytics/overview', { params: { range } });
  return response.data;
};

export const getBorrowingTrends = async (range = 'all') => {
  const response = await api.get('/analytics/borrowing-trends', { params: { range } });
  return response.data;
};

export const getRepaymentTrends = async (range = 'all') => {
  const response = await api.get('/analytics/repayment-trends', { params: { range } });
  return response.data;
};

export const getLoanComparison = async (range = 'all') => {
  const response = await api.get('/analytics/loan-comparison', { params: { range } });
  return response.data;
};

export const getFinancialForecast = async (extraMonthlyBudget = 1000) => {
  const response = await api.get('/analytics/forecast', {
    params: { extraMonthlyBudget },
  });
  return response.data;
};

export const getAnalyticsInsights = async () => {
  const response = await api.get('/analytics/insights');
  return response.data;
};
