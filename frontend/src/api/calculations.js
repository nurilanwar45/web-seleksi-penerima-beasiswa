import api from './axios';

export const calculate = (periodId, data = {}) =>
  api.post(`/api/v1/selection-periods/${periodId}/calculate`, data);

export const getResults = (periodId, params = {}) =>
  api.get(`/api/v1/selection-periods/${periodId}/results`, { params });

export const getCalculationRun = (runId) =>
  api.get(`/api/v1/calculation-runs/${runId}`);

export const finalize = (periodId, data) =>
  api.post(`/api/v1/selection-periods/${periodId}/finalize`, data);

export const exportResultsCsv = (periodId) =>
  api.get(`/api/v1/selection-periods/${periodId}/export/results-csv`, {
    responseType: 'blob',
  });
