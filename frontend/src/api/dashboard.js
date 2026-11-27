import api from './axios';

export const getDashboard = (periodId) =>
  api.get('/api/v1/dashboard', {
    params: periodId ? { period_id: periodId } : {},
  });
