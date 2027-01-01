import api from "../api/axios";

/**
 * Auth service mapped to /api/v1/users/* (public auth + session endpoints)
 */
const authService = {
  /**
   * POST /users/register
   * Supports email flow: { fullName, email, password }
   * or Google flow: { authProvider: "google", idToken } (or googleToken)
   */
  register: (payload) => api.post("/users/register", payload),

  /**
   * POST /users/verify-email
   * Body: { email, otp }
   */
  verifyEmailOtp: (payload) => api.post("/users/verify-email", payload),

  /**
   * POST /users/resend-verification-otp
   * Body: { email }
   */
  resendVerificationOtp: (payload) =>
    api.post("/users/resend-verification-otp", payload),

  /**
   * POST /users/login
   * Supports email flow: { email, password }
   * or Google flow: { authProvider: "google", idToken } (or googleToken)
   */
  login: (payload) => api.post("/users/login", payload),

  /**
   * POST /users/logout (Secured)
   */
  logout: () => api.post("/users/logout"),

  /**
   * POST /users/refresh-token
   * Uses HTTP-only refreshToken cookie (optional body: { refreshToken })
   */
  refreshToken: (payload = {}) => api.post("/users/refresh-token", payload),

  /**
   * POST /users/forgot-password
   * Body: { email }
   */
  forgotPassword: (payload) => api.post("/users/forgot-password", payload),

  /**
   * POST /users/reset-password
   * Body: { email, otp, newPassword }
   */
  resetPassword: (payload) => api.post("/users/reset-password", payload),
};

export default authService;
