import api from './api';

export const getLoans = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const response = await api.get('/loans', { params: cleanParams });
  return response.data;
};

export const getLoanById = async (id) => {
  const response = await api.get(`/loans/${id}`);
  return response.data;
};

export const createLoan = async (payload) => {
  const response = await api.post('/loans', payload);
  return response.data;
};

export const updateLoan = async (id, payload) => {
  const response = await api.put(`/loans/${id}`, payload);
  return response.data;
};

export const deleteLoan = async (id) => {
  const response = await api.delete(`/loans/${id}`);
  return response.data;
};
