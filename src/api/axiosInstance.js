import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const USE_MOCK_API =
  import.meta.env.VITE_USE_MOCK_API !== 'false';

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    try {
      const sessionRaw = localStorage.getItem('bm_auth_session');
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        if (session?.accessToken) {
          config.headers.Authorization = `Bearer ${session.accessToken}`;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status;
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';

    if (status === 401) {
      localStorage.removeItem('bm_auth_session');
    }

    return Promise.reject({
      status: status || 500,
      message,
      raw: error,
    });
  }
);

export default axiosInstance;
