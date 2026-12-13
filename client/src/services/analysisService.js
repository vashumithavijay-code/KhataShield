import api from './api';

export const getDashboardAnalytics = async () => {
  const response = await api.get('/analysis/dashboard');
  return response.data;
};

export const getLoanAnalysis = async (id) => {
  const response = await api.get(`/analysis/loan/${id}`);
  return response.data;
};

export const previewLoanCalculation = async (payload) => {
  const response = await api.post('/analysis/calculate', payload);
  return response.data;
};
