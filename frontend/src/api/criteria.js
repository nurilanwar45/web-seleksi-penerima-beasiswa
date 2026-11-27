import api from './axios';

export const getCriteria = (periodId) =>
  api.get(`/api/v1/selection-periods/${periodId}/criteria`);

export const updateCriteriaBatch = (periodId, data) =>
  api.put(`/api/v1/selection-periods/${periodId}/criteria`, data);
