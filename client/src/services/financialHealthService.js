import api from './api';

export const getFinancialHealthOverview = async () => {
  const response = await api.get('/financial-health/overview');
  return response.data;
};

export const getFinancialHealthScore = async () => {
  const response = await api.get('/financial-health/score');
  return response.data;
};

export const updateFinancialProfile = async (payload) => {
  const response = await api.put('/financial-health/profile', payload);
  return response.data;
};

export const getFinancialRecommendations = async () => {
  const response = await api.get('/financial-health/recommendations');
  return response.data;
};

export const generateDebtPlan = async (payload) => {
  const response = await api.post('/financial-health/debt-plan', payload);
  return response.data;
};
