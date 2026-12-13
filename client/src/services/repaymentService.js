import api from './api';

export const getLoanRepayments = async (loanId) => {
  const response = await api.get(`/loans/${loanId}/repayments`);
  return response.data;
};

export const recordRepayment = async (loanId, payload) => {
  const response = await api.post(`/loans/${loanId}/repayments`, payload);
  return response.data;
};

export const getAllRepayments = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const response = await api.get('/repayments', { params: cleanParams });
  return response.data;
};

export const deleteRepayment = async (repaymentId) => {
  const response = await api.delete(`/repayments/${repaymentId}`);
  return response.data;
};
