import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Session token helper for cross-origin deployments where cookies may be restricted.
// All application data always lives strictly in PostgreSQL.
const TOKEN_KEY = 'leavedesk_session_token';

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server. Please check your connection.');
    const enriched = new Error(message);
    enriched.status = error.response?.status;
    enriched.details = error.response?.data?.details;
    enriched.original = error;
    return Promise.reject(enriched);
  }
);

export default api;
