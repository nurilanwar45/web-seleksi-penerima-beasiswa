import api from './axios';

export const getPeriods = () => api.get('/api/v1/selection-periods');

export const createPeriod = (data) =>
  api.post('/api/v1/selection-periods', data);

export const getPeriod = (id) => api.get(`/api/v1/selection-periods/${id}`);

export const updatePeriod = (id, data) =>
  api.patch(`/api/v1/selection-periods/${id}`, data);

export const transitionStatus = (id, status) =>
  api.post(`/api/v1/selection-periods/${id}/transition`, { status });

export const getAssessors = (id) =>
  api.get(`/api/v1/selection-periods/${id}/assessors`);

export const assignAssessor = (id, userId) =>
  api.post(`/api/v1/selection-periods/${id}/assessors`, { user_id: userId });

export const removeAssessor = (id, userId) =>
  api.delete(`/api/v1/selection-periods/${id}/assessors/${userId}`);
