import axios from 'axios';
import toast from 'react-hot-toast';

/**
 * Axios instance — all API calls go through here.
 * Interceptors handle:
 *   1. Attaching the access token to every request
 *   2. Auto-refreshing when the token expires (401 response)
 *   3. Showing toast errors for failed requests
 *
 * Bug #3 fix: withCredentials:true sends the httpOnly refreshToken cookie
 * automatically on every request to the same origin (and cross-origin when
 * the server sets sameSite:'none' + secure:true in production).
 * JS never touches the refresh token — XSS can only steal the 15-min access
 * token, not escalate to a 7-day persistent session.
 */
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,  // ← send httpOnly cookies on every request
});

// ── Request interceptor: attach JWT ──────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

// ── Response interceptor: handle 401 with refresh ────────
let isRefreshing = false;
let failedQueue  = [];  // requests waiting while refresh is in-flight

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue the request until refresh resolves
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Bug #3 fix: no refreshToken in body — the httpOnly cookie is sent
        // automatically because withCredentials:true is set on the instance.
        // Use raw axios (not `api`) to avoid triggering this interceptor again.
        const { data } = await axios.post(
          '/api/auth/refresh',
          {},                        // empty body — cookie carries the token
          { withCredentials: true }
        );
        const newToken = data.accessToken;

        localStorage.setItem('accessToken', newToken);
        api.defaults.headers.common.Authorization = `Bearer ${newToken}`;

        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        // Refresh failed (cookie expired, account deactivated, etc.) — force logout
        localStorage.removeItem('accessToken');
        window.dispatchEvent(new CustomEvent('auth:logout'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    // Show toast for all other errors except 401 (handled above)
    const message = error.response?.data?.message || 'Something went wrong';
    if (error.response?.status !== 401) toast.error(message);

    return Promise.reject(error);
  }
);

export default api;
