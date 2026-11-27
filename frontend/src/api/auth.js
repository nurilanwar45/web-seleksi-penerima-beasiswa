import api from './axios';

export const getCsrfCookie = () => api.get('/sanctum/csrf-cookie');

export const login = async (email, password) => {
  await getCsrfCookie();
  return api.post('/login', { email, password });
};

export const logout = () => api.post('/logout');

export const getUser = () => api.get('/api/v1/me');
