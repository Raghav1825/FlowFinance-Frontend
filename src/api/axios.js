import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:7000/api/v1";

/**
 * Auth endpoints that should NOT trigger a silent token refresh on 401.
 */
const AUTH_SKIP_REFRESH_PATHS = [
  "/users/login",
  "/users/register",
  "/users/verify-email",
  "/users/resend-verification-otp",
  "/users/refresh-token",
  "/users/forgot-password",
  "/users/reset-password",
  "/users/logout",
];

/**
 * Shared Axios instance configured for HTTP-only JWT cookies.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Normalize backend ApiError / network errors into a consistent Error object.
 */
export function normalizeApiError(error) {
  const statusCode = error?.response?.status ?? null;
  const payload = error?.response?.data;

  let message = "Something went wrong. Please try again.";

  if (typeof payload === "string" && payload.trim()) {
    // Express HTML error fallback sometimes returns a string
    message = payload.includes("<html")
      ? `Request failed with status ${statusCode || "error"}`
      : payload.trim();
  } else if (payload?.message) {
    message = payload.message;
  } else if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    const first = payload.errors[0];
    message = typeof first === "string" ? first : first?.message || message;
  } else if (error?.message) {
    message = error.message;
  }

  const normalized = new Error(message);
  normalized.statusCode = statusCode;
  normalized.errors = Array.isArray(payload?.errors) ? payload.errors : [];
  normalized.success = false;
  normalized.data = payload?.data ?? null;
  normalized.originalError = error;

  return normalized;
}

// Refresh-token queue state so concurrent 401s share a single refresh call
let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error) => {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve();
    }
  });
  pendingQueue = [];
};

const shouldSkipRefresh = (url = "") =>
  AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));

api.interceptors.response.use(
  // Unwrap Axios envelope so callers receive backend ApiResponse directly:
  // { statusCode, data, message, success }
  (response) => response.data,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch((queueErr) => Promise.reject(normalizeApiError(queueErr)));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh endpoint directly via base axios to avoid interceptor recursion
        await axios.post(
          `${API_BASE_URL}/users/refresh-token`,
          {},
          { withCredentials: true }
        );
        processQueue(null);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        return Promise.reject(normalizeApiError(refreshError));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export default api;
