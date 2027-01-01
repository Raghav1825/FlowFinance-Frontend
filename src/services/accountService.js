import api from "../api/axios";

/**
 * Account service mapped to /api/v1/accounts/*
 */
const accountService = {
  /**
   * POST /accounts/create-account
   * Body: { accountName, type?: "bank"|"cash"|"card"|"wallet", balance?, icon?, color? }
   */
  createAccount: (payload) => api.post("/accounts/create-account", payload),

  /**
   * GET /accounts/get-accounts
   * Query: { type? }
   */
  getAccounts: (params) => api.get("/accounts/get-accounts", { params }),

  /**
   * GET /accounts/get-account/:accountId
   */
  getAccountById: (accountId) => api.get(`/accounts/get-account/${accountId}`),

  /**
   * PATCH /accounts/update-account/:accountId
   * Body: { accountName?, type?, balance?, icon?, color? }
   */
  updateAccount: (accountId, payload) =>
    api.patch(`/accounts/update-account/${accountId}`, payload),

  /**
   * DELETE /accounts/delete-account/:accountId
   */
  deleteAccount: (accountId) =>
    api.delete(`/accounts/delete-account/${accountId}`),
};

export default accountService;
