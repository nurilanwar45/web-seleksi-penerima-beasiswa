import api from './axios';

export const getAssessmentMatrix = (periodId) =>
  api.get(`/api/v1/selection-periods/${periodId}/assessments`);

export const saveAssessmentBatch = (periodId, data) =>
  api.put(`/api/v1/selection-periods/${periodId}/assessments`, data);
