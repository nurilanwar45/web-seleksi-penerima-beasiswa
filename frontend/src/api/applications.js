import api from './axios';

export const getApplications = (periodId) =>
  api.get(`/api/v1/selection-periods/${periodId}/applications`);

export const addApplication = (periodId, studentId) =>
  api.post(`/api/v1/selection-periods/${periodId}/applications`, {
    student_id: studentId,
  });

export const removeApplication = (periodId, appId) =>
  api.delete(`/api/v1/selection-periods/${periodId}/applications/${appId}`);
