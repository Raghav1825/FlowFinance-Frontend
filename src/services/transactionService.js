import api from "../api/axios";

const MULTIPART_CONFIG = {
  headers: { "Content-Type": "multipart/form-data" },
};

/**
 * Transaction service mapped to /api/v1/transactions/*
 */
const transactionService = {
  /**
   * POST /transactions/add-transaction
   * Accepts a plain JSON object or FormData (when attaching `bill_image`).
   */
  addTransaction: (payload) =>
    payload instanceof FormData
      ? api.post("/transactions/add-transaction", payload, MULTIPART_CONFIG)
      : api.post("/transactions/add-transaction", payload),

  /**
   * GET /transactions/get-transactions
   * Query: { type?, category_id?, goal_id?, trip_id?, startDate?, endDate?, search?, page?, limit?, sortBy?, sortOrder? }
   */
  getTransactions: (params) =>
    api.get("/transactions/get-transactions", { params }),

  /**
   * GET /transactions/get-transactions-in-slot
   * Query: { startDate, endDate, type?, category_id? }
   */
  getTransactionsInSlot: (params) =>
    api.get("/transactions/get-transactions-in-slot", { params }),

  /**
   * GET /transactions/get-dashboard-stats
   * Query: { startDate?, endDate? }
   */
  getDashboardStats: (params) =>
    api.get("/transactions/get-dashboard-stats", { params }),

  /**
   * GET /transactions/get-transaction/:transactionId
   */
  getTransactionById: (transactionId) =>
    api.get(`/transactions/get-transaction/${transactionId}`),

  /**
   * PATCH /transactions/update-transaction/:transactionId
   */
  updateTransaction: (transactionId, payload) =>
    api.patch(`/transactions/update-transaction/${transactionId}`, payload),

  /**
   * DELETE /transactions/delete-transaction/:transactionId
   */
  deleteTransaction: (transactionId) =>
    api.delete(`/transactions/delete-transaction/${transactionId}`),

  /**
   * POST /transactions/upload-receipt/:transactionId
   * Accepts FormData containing `bill_image` file field.
   */
  uploadReceipt: (transactionId, formData) =>
    api.post(
      `/transactions/upload-receipt/${transactionId}`,
      formData,
      MULTIPART_CONFIG
    ),

  /**
   * DELETE /transactions/delete-receipt/:transactionId
   */
  deleteReceipt: (transactionId) =>
    api.delete(`/transactions/delete-receipt/${transactionId}`),
};

export default transactionService;
