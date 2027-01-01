import axios from 'axios';
import type { ApiError } from '../../types/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  // baseURL: 'http://192.168.1.9:3000/api/v1',
  // headers: { 'Content-Type': 'application/json' },
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('event-platform-token');
  // Per-request credentials are used by the public checkout flow for its
  // short-lived registration token. Keep those explicit credentials intact.
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});
api.interceptors.response.use((response) => response, (error) => {
  const normalized: ApiError = { message: error.response?.data?.message ?? 'Something went wrong. Please try again.', details: error.response?.data?.details, status: error.response?.status };
  if (error.response?.status === 401) window.dispatchEvent(new Event('auth:expired'));
  return Promise.reject(normalized);
});
export default api;
